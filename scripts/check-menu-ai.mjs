import assert from "node:assert/strict";
import {
  MAX_MENU_IMAGE_BYTES,
  analyzeMenuImage,
  analyzeMenuText,
} from "../functions/_shared/menu-analysis.js";

// Exercise the real menu pipeline without credentials, network calls, or new dependencies.
const fakeKey = "dishkai-test-bridge-not-a-real-secret";
const localKey = "fake-direct-openai-test-key";
const bridgeUrl = "https://www.mapkai.com/api/dishkai/menu-credit";
const env = { DISHKAI_MENU_BRIDGE_SECRET: fakeKey };
const oldConfig = {
  DISHKAI_AI_API_KEY: "ignored-key", OPENAI_API_KEY: "ignored-global-key",
  DISHKAI_GEMINI_API_KEY: "ignored-provider-key", GEMINI_API_KEY: "ignored-google-key",
  DISHKAI_AI_PROVIDER: "gemini", DISHKAI_AI_PROVIDER_FALLBACK: "true",
  DISHKAI_AI_MODEL: "ignored-model", DISHKAI_AI_VISION_MODEL: "ignored-vision-model",
  OPENAI_MODEL: "ignored-global-model",
};
const image = new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" });
const cases = [];

function check(name, run) {
  cases.push({ name, run });
}

function extractedItem(orderIndex, originalName, canonicalCandidate = originalName) {
  return {
    orderIndex,
    originalName,
    cleanName: canonicalCandidate,
    canonicalCandidate,
    matchCandidates: [canonicalCandidate],
    detectedLanguage: "en",
    possibleCategory: "",
    notes: "",
  };
}

function completion(items = [extractedItem(1, "Pad Thai")], overrides = {}) {
  return new Response(JSON.stringify({
    choices: [{
      finish_reason: "stop",
      message: {
        content: JSON.stringify({
          menuText: items.map((item) => item.originalName).join("\n"),
          items,
        }),
      },
      ...overrides,
    }],
  }), { status: 200, headers: { "Content-Type": "application/json" } });
}

function upstreamError(status, code, type = "api_error") {
  return new Response(JSON.stringify({
    error: {
      code,
      type,
      message: `Upstream account details must stay private: ${fakeKey}`,
    },
  }), {
    status,
    headers: { "Content-Type": "application/json", "Retry-After": "0" },
  });
}

async function withFetch(responses, run) {
  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;
  const originalConsoleWarn = console.warn;
  const calls = [];
  const logs = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, options, body: JSON.parse(options.body || "{}") });
    assert.ok(responses.length, "Unexpected extra request or unbounded retry");
    const next = responses.shift();
    if (typeof next === "function") return next(url, options);
    return next;
  };
  console.error = (...args) => logs.push(args);
  console.warn = (...args) => logs.push(args);
  try {
    await run(calls, logs);
    assert.equal(responses.length, 0, "A planned model request was skipped");
    for (const { url, options, body } of calls) {
      const direct = url === "https://api.openai.com/v1/chat/completions";
      assert.ok(direct || url === bridgeUrl);
      assert.equal(options.method, "POST");
      assert.equal(options.redirect, "manual");
      const headers = new Headers(options.headers);
      assert.equal(headers.get("Authorization"), "Bearer " + (direct ? localKey : fakeKey));
      assert.equal(headers.get("Content-Type"), "application/json");
      assert.deepEqual([...headers.keys()].sort(), ["authorization", "content-type"]);
      assert.equal(body.model, "gpt-5.4-mini");
      assert.deepEqual(body.messages[0], { role: "system", content: "Return valid JSON only. Do not include markdown." });
      assert.equal(body.messages.length, 2);
      assert.equal(body.messages[1].role, "user");
      assert.equal(body.response_format.type, "json_schema");
      assert.equal(body.response_format.json_schema.strict, true);
      assert.ok(["dishkai_menu_extraction", "dishkai_ai_fallback_cards"].includes(body.response_format.json_schema.name));
      assert.equal(body.store, direct ? false : undefined);
      for (const key of [fakeKey, localKey]) {
        assert.ok(!options.body.includes(key));
        assert.ok(!JSON.stringify(logs).includes(key));
      }
    }
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  }
}

async function imageAnalysis(overrides = {}) {
  return analyzeMenuImage({ image, env, ...overrides });
}

function assertFailure(result, code, statusCode) {
  assert.equal(result.ok, false);
  assert.equal(result.error, code);
  assert.equal(result.statusCode, statusCode);
  assert.deepEqual(result.items, []);
  assert.equal(result.privacy.uploadedImagesStored, false);
  assert.ok(!JSON.stringify(result).includes(fakeKey), "Provider details leaked into a public response");
}

check("Photo extraction preserves menu order, original names, and verified aliases", async () => {
  const menu = [
    extractedItem(3, "Pad Thai with shrimp", "Pad Thai"),
    extractedItem(1, "Nasi goreng €14", "nasi goreng"),
    extractedItem(2, "Meteor chef surprise"),
  ];
  await withFetch([completion(menu)], async (calls) => {
    const result = await imageAnalysis({ targetLanguage: "zh" });
    assert.equal(result.ok, true);
    assert.equal(result.extractionSource, "openai-vision");
    assert.deepEqual(result.items.map((item) => item.orderIndex), [1, 2, 3]);
    assert.deepEqual(result.items.map((item) => item.originalName), [
      "Nasi goreng €14", "Meteor chef surprise", "Pad Thai with shrimp",
    ]);
    assert.deepEqual(result.items.map((item) => item.matchedDishId), ["nasi-goreng", null, "pad-thai"]);
    assert.deepEqual(result.items.map((item) => item.matchStatus), ["matched", "unmatched", "matched"]);
    assert.equal(result.items[0].card.metadataSource, "dishkai-database");
    assert.equal(result.items[0].card.verified, true);
    assert.equal(result.items[1].card.verified, false);
    assert.equal(result.privacy.uploadedImagesStored, false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, bridgeUrl);
    assert.equal(calls[0].body.messages[1].content[1].image_url.detail, "original");
    assert.equal(calls[0].body.response_format.json_schema.strict, true);
    assert.ok(calls[0].body.messages[1].content[1].image_url.url.startsWith("data:image/jpeg;base64,"));
  });
});

check("Text extraction uses the same metadata pipeline", async () => {
  await withFetch([completion([extractedItem(1, "Nasi goreng")])], async (calls) => {
    const result = await analyzeMenuText({ menuText: "Nasi goreng", env });
    assert.equal(result.ok, true);
    assert.equal(result.extractionSource, "openai");
    assert.equal(result.items[0].matchedDishId, "nasi-goreng");
    assert.equal(result.items[0].card.verified, true);
    assert.equal(calls.length, 1);
  });
});

check("Exact menu names with stored images skip online AI completely in the scanner", async () => {
  await withFetch([], async calls => {
    const result = await analyzeMenuText({ env, progressive: true, menuText: "Carbonara\n提拉米苏\nMisosoep" });
    assert.equal(result.extractionSource, "local-parser");
    assert.deepEqual(result.items.map(item => item.matchedDishId), ["carbonara", "tiramisu", "miso-soup"]);
    assert.ok(result.items.every(item => item.card.imagePath && !item.imageTicket && !item.generationTicket));
    assert.equal(calls.length, 0);
  });
});

check("Whole-menu image and text extraction have larger output budgets", async () => {
  const menu = Array.from({ length: 40 }, (_, index) => extractedItem(index + 1, `Pad Thai ${index + 1}`, "Pad Thai"));
  await withFetch([completion(menu), completion(menu)], async (calls) => {
    assert.equal((await imageAnalysis()).items.length, 40);
    assert.equal((await analyzeMenuText({ menuText: menu.map((item) => item.originalName).join("\n"), env })).items.length, 40);
    assert.ok(calls[0].body.max_completion_tokens >= 10_000, "Image OCR still has a small single-response budget");
    assert.ok(calls[1].body.max_completion_tokens >= 6_000, "Long text menus still have a small single-response budget");
    assert.ok(calls[1].body.max_completion_tokens <= 12_000, "Text output budget has no upper bound");
  });
});

check("Compact OCR returns names in array order without repeating a transcript", async () => {
  const items = ["Nasi goreng", "Pad Thai"].map(originalName => ({
    originalName, cleanName: "", canonicalCandidate: originalName,
    matchCandidates: [], detectedLanguage: "en", possibleCategory: "",
  }));
  const content = JSON.stringify({ menuText: "", items });
  await withFetch([completion([], { message: { content } })], async calls => {
    const result = await imageAnalysis();
    assert.deepEqual(result.items.map(item => [item.orderIndex, item.matchedDishId]), [[1, "nasi-goreng"], [2, "pad-thai"]]);
    const { properties } = calls[0].body.response_format.json_schema.schema;
    assert.deepEqual(properties.menuText.enum, [""]);
    assert.deepEqual(properties.items.items.required, Object.keys(items[0]));
  });
});

check("Long pasted menus keep every line, including names beyond the former cutoffs", async () => {
  const names = ["Nasi goreng", "芒果".repeat(6500) + "🥭", "Pad Thai"];
  const menuText = names.join("\r\n");
  await withFetch([completion([extractedItem(1, names[0])]), completion()], async calls => {
    for (const settings of [{}, env]) {
      const result = await analyzeMenuText({ menuText, env: settings, progressive: true });
      assert.deepEqual(result.items.map(item => item.originalName), names);
      assert.equal(result.items[1].cleanName, names[1]);
      assert.ok(!result.items[1].generationTicket);
      assert.equal(result.items[2].matchedDishId, "pad-thai");
    }
    assert.equal(calls.length, 2);
    assert.ok(calls.every(call => !call.options.body.includes("芒果")));
  });
});

check("A direct API request batches on line boundaries and renumbers results globally", async () => {
  const names = Array.from({ length: 99 }, (_, i) => "Pad Thai " + (i + 1) + " " + "x".repeat(126));
  const groups = [names.slice(0, 48), names.slice(48, 96), names.slice(96)];
  const responses = groups.map(group => completion(group.map((name, i) => extractedItem(i + 1, name, "Pad Thai"))));
  await withFetch(responses, async calls => {
    const result = await analyzeMenuText({ menuText: names.join("\n"), env });
    assert.equal(result.extractionSource, "openai");
    assert.deepEqual(result.items.map(item => item.originalName), names);
    assert.ok(result.items.every((item, i) => item.orderIndex === i + 1 && item.matchedDishId === "pad-thai"));
    assert.deepEqual(calls.map(call => call.body.messages[1].content.split("\nmenuText:\n")[1]), groups.map(group => group.join("\n")));
  });
});

check("Only an explicit output cutoff subdivides text, without using partial JSON", async () => {
  const names = ["Nasi goreng", "Pad Thai"];
  await withFetch([
    completion([extractedItem(1, "Wrong partial item")], { finish_reason: "length" }),
    ...names.map(name => completion([extractedItem(1, name)])),
  ], async calls => {
    const result = await analyzeMenuText({ menuText: names.join("\n"), env });
    assert.deepEqual(result.items.map(item => item.originalName), names);
    assert.equal(result.extractionSource, "openai");
    assert.equal(calls.length, 3);
    assert.ok(calls[1].body.messages[1].content.endsWith("\n" + names[0]));
    assert.ok(calls[2].body.messages[1].content.endsWith("\n" + names[1]));
  });
});

check("Refused rows in a mixed scan never become generation tickets or estimate inputs", async () => {
  const names = [...Array(47).fill("Pad Thai"), "Quince Cloudcake", "Berry Cloudcake"];
  const first = () => completion(names.slice(0, 48).map((name, i) => extractedItem(i + 1, name)));
  const refusal = () => completion([], { finish_reason: "content_filter" });
  await withFetch([first(), refusal()], async calls => {
    const result = await analyzeMenuText({ menuText: names.join("\n"), env, progressive: true });
    assert.equal(result.extractionSource, "openai-local");
    assert.deepEqual(result.items.map(item => item.originalName), names);
    assert.ok(result.items[47].generationTicket);
    assert.ok(!result.items[48].generationTicket && !result.items[48].imageTicket);
    assert.equal(calls.length, 2);
  });
  await withFetch([first(), refusal(), completion([], { message: { content: '{"cards":[]}' } })], async calls => {
    await analyzeMenuText({ menuText: names.join("\n"), env: { ...env, DISHKAI_ENABLE_AI_FALLBACK: "true" } });
    assert.equal(calls.length, 3);
    assert.ok(calls[2].body.messages[1].content.includes(names[47]));
    assert.ok(!calls[2].body.messages[1].content.includes(names[48]));
  });
});

check("Per-request model budgets fall back to complete rows without losing the tail", async () => {
  const names = Array.from({ length: 10 }, (_, i) => "Pad Thai " + i + " " + "x".repeat(4000));
  const responses = names.slice(0, 8).map(name => completion([extractedItem(1, name, "Pad Thai")]));
  await withFetch(responses, async calls => {
    const result = await analyzeMenuText({ menuText: names.join("\n"), env });
    assert.equal(result.extractionSource, "openai-local");
    assert.deepEqual(result.items.map(item => item.originalName), names);
    assert.equal(calls.length, 8);
    assert.ok(calls.every(call => call.body.messages[1].content.length < 24_000));
  });
});

check("The legacy estimate path handles more than 30 unknown items in ordered batches", async () => {
  const menu = Array.from({ length: 35 }, (_, i) => extractedItem(i + 1, "Quince Cloudcake " + i));
  const responses = [completion(menu)];
  for (let start = 0; start < menu.length; start += 8) {
    const cards = menu.slice(start, start + 8).map(item => ({ orderIndex: item.orderIndex, familiarName: item.originalName }));
    responses.push(completion([], { message: { content: JSON.stringify({ cards }) } }));
  }
  await withFetch(responses, async calls => {
    const result = await imageAnalysis({ env: { ...env, DISHKAI_ENABLE_AI_FALLBACK: "true" } });
    assert.equal(calls.length, 6);
    assert.ok(calls.slice(1).every(call => call.body.max_completion_tokens <= 3500));
    assert.equal(result.aiGeneratedItems.length, menu.length);
    assert.deepEqual(result.items.map(item => item.card.familiarName), menu.map(item => item.originalName));
  });
});

check("A length-limited response fails clearly even when its JSON parses", async () => {
  await withFetch([completion(undefined, { finish_reason: "length" })], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_OUTPUT_TRUNCATED", 502);
    assert.equal(calls.length, 1);
  });
});

check("Malformed model JSON fails clearly", async () => {
  await withFetch([completion(undefined, { message: { content: '{"items":[' } })], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_INVALID_RESPONSE", 502);
    assert.equal(calls.length, 1);
  });
});

check("Invalid upstream HTTP JSON fails clearly", async () => {
  await withFetch([new Response("not-json", { status: 200 })], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_INVALID_RESPONSE", 502);
    assert.equal(calls.length, 1);
  });
});

check("Model refusal returns its own safe error", async () => {
  await withFetch([completion(undefined, { message: { content: null, refusal: `Private upstream refusal: ${fakeKey}` } })], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_RESPONSE_REFUSED", 422);
    assert.equal(calls.length, 1);
  });
});

check("Content filtering returns a refusal error", async () => {
  await withFetch([completion(undefined, { finish_reason: "content_filter" })], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_RESPONSE_REFUSED", 422);
    assert.equal(calls.length, 1);
  });
});

for (const quotaCode of ["insufficient_quota", "billing_hard_limit_reached"]) {
  check(`Quota error ${quotaCode} is not retried or exposed`, async () => {
    await withFetch([upstreamError(429, quotaCode)], async (calls) => {
      assertFailure(await imageAnalysis(), "AI_QUOTA_EXCEEDED", 503);
      assert.equal(calls.length, 1);
    });
  });
}

for (const [status, providerCode, expectedCode, expectedStatus] of [
  [401, "invalid_api_key", "AI_AUTH_ERROR", 503],
  [404, "model_not_found", "AI_MODEL_UNAVAILABLE", 503],
  [400, "invalid_request_error", "AI_INVALID_REQUEST", 502],
]) {
  check(`HTTP ${status} classifies ${expectedCode} without retry`, async () => {
    await withFetch([upstreamError(status, providerCode, "invalid_request_error")], async (calls) => {
      assertFailure(await imageAnalysis(), expectedCode, expectedStatus);
      assert.equal(calls.length, 1);
    });
  });
}

check("A confirmed rate-limit rejection retries once and recovers", async () => {
  await withFetch([upstreamError(429, "rate_limit_exceeded"), completion()], async (calls) => {
    const result = await imageAnalysis();
    assert.equal(result.ok, true);
    assert.equal(result.items[0].matchedDishId, "pad-thai");
    assert.equal(calls.length, 2);
  });
});

check("Repeated rate limits stop after two attempts", async () => {
  await withFetch([upstreamError(429, "rate_limit_exceeded"), upstreamError(429, "rate_limit_exceeded")], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_RATE_LIMITED", 429);
    assert.equal(calls.length, 2);
  });
});

for (const status of [429, 500, 502, 504]) {
  check("Ambiguous HTTP " + status + " does not resend a menu", async () => {
    await withFetch([new Response("Upstream debug " + fakeKey, { status })], async (calls) => {
      assertFailure(await imageAnalysis(), status === 429 ? "AI_RATE_LIMITED" : "AI_SERVICE_UNAVAILABLE", status === 429 ? 429 : 503);
      assert.equal(calls.length, 1);
    });
  });
}

check("A redirect never receives the authenticated request", async () => {
  await withFetch([Response.redirect("https://redirect.invalid/", 307)], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_SERVICE_UNAVAILABLE", 503);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, bridgeUrl);
  });
});

check("Long provider retry delays return promptly instead of waiting", async () => {
  const response = upstreamError(429, "rate_limit_exceeded");
  response.headers.set("Retry-After", "120");
  await withFetch([response], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_RATE_LIMITED", 429);
    assert.equal(calls.length, 1);
  });
});

for (const failure of [
  new TypeError("Private network error " + fakeKey),
  new DOMException("Private upstream error " + fakeKey, "NetworkError"),
  Object.assign(new Error("Private transport message " + fakeKey), { code: "AI_UNTRUSTED" }),
]) {
  check(failure.name + " transport failure is sanitized and never retried", async () => {
    await withFetch([() => { throw failure; }], async (calls) => {
      assertFailure(await imageAnalysis(), "AI_SERVICE_UNAVAILABLE", 503);
      assert.equal(calls.length, 1);
    });
  });
}

check("Fetch timeout is not retried", async () => {
  await withFetch([() => { throw new DOMException("Timeout", "AbortError"); }], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_REQUEST_TIMEOUT", 504);
    assert.equal(calls.length, 1);
  });
});

check("Response-body timeout is classified and not retried", async () => {
  await withFetch([{
    ok: true,
    status: 200,
    headers: new Headers(),
    text: async () => { throw new DOMException("Body timeout", "AbortError"); },
    json: async () => { throw new DOMException("Body timeout", "AbortError"); },
  }], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_REQUEST_TIMEOUT", 504);
    assert.equal(calls.length, 1);
  });
});

check("The request deadline remains active while reading its response body", async () => {
  const originalSetTimeout = globalThis.setTimeout;
  // Shorten only long request deadlines. A separate guard lets the old bug fail promptly.
  globalThis.setTimeout = (callback, delay, ...args) => originalSetTimeout(callback, delay >= 10_000 ? 10 : delay, ...args);
  try {
    await withFetch([(_url, options) => {
      const readBody = () => new Promise((resolve, reject) => {
        const guard = originalSetTimeout(() => resolve(JSON.stringify({ choices: [{
          finish_reason: "stop",
          message: { content: JSON.stringify({ menuText: "Pad Thai", items: [extractedItem(1, "Pad Thai")] }) },
        }] })), 100);
        options.signal.addEventListener("abort", () => {
          clearTimeout(guard);
          reject(new DOMException("Response-body deadline", "AbortError"));
        }, { once: true });
      });
      return { ok: true, status: 200, headers: new Headers(), text: readBody, json: async () => JSON.parse(await readBody()) };
    }], async (calls) => {
      assertFailure(await imageAnalysis(), "AI_REQUEST_TIMEOUT", 504);
      assert.equal(calls.length, 1);
    });
  } finally {
    globalThis.setTimeout = originalSetTimeout;
  }
});

check("Pasted text retains local aliases and order when the account has no quota", async () => {
  await withFetch([upstreamError(429, "insufficient_quota")], async (calls) => {
    const result = await analyzeMenuText({ menuText: "Nasi goreng\nPad Thai\nMeteor chef surprise", env });
    assert.equal(result.ok, true);
    assert.equal(result.extractionSource, "local-fallback");
    assert.deepEqual(result.items.map((item) => item.originalName), ["Nasi goreng", "Pad Thai", "Meteor chef surprise"]);
    assert.deepEqual(result.items.map((item) => item.matchedDishId), ["nasi-goreng", "pad-thai", null]);
    assert.equal(result.items[2].card.verified, false);
    assert.equal(calls.length, 1);
  });
});

check("Oversized upload fails before reading the file or calling OpenAI", async () => {
  await withFetch([], async (calls) => {
    assertFailure(await imageAnalysis({ image: {
      type: "image/jpeg",
      size: MAX_MENU_IMAGE_BYTES + 1,
      arrayBuffer: async () => { throw new Error("Oversized image must not be read"); },
    } }), "IMAGE_TOO_LARGE", 413);
    assert.equal(calls.length, 0);
  });
});

check("Unsupported upload fails before calling OpenAI", async () => {
  await withFetch([], async (calls) => {
    assertFailure(await imageAnalysis({ image: new Blob(["fake-heic"], { type: "image/heic" }) }), "UNSUPPORTED_IMAGE_TYPE", 415);
    assert.equal(calls.length, 0);
  });
});

check("Missing upload fails before calling OpenAI", async () => {
  await withFetch([], async (calls) => {
    assertFailure(await imageAnalysis({ image: undefined }), "IMAGE_REQUIRED", 400);
    assert.equal(calls.length, 0);
  });
});

check("Missing backend key returns configuration error without an external call", async () => {
  await withFetch([], async (calls) => {
    assertFailure(await imageAnalysis({ env: {} }), "IMAGE_AI_NOT_CONFIGURED", 503);
    assert.equal(calls.length, 0);
  });
});

check("Production ignores old credentials, Workers AI, and even a direct local key", async () => {
  let workerCalls = 0;
  const disabled = {
    ...oldConfig, openai_free_credit_key: localKey, DISHKAI_ENABLE_AI_FALLBACK: "true",
    AI: { run() { workerCalls += 1; } },
  };
  await withFetch([], async (calls) => {
    assertFailure(await imageAnalysis({ env: disabled }), "IMAGE_AI_NOT_CONFIGURED", 503);
    const result = await analyzeMenuText({ env: disabled, menuText: "Pad Thai\nZorble Fantasia" });
    assert.equal(result.extractionSource, "local-fallback");
    assert.equal(result.aiFallbackSource, "none");
    assert.equal(result.items[0].matchedDishId, "pad-thai");
    assert.equal(calls.length + workerCalls, 0);
  });
});

check("A local server can explicitly use the credit key without forwarding it to MapKAI", async () => {
  const localEnv = { ...oldConfig, DISHKAI_LOCAL_DEV: "true", openai_free_credit_key: localKey };
  await withFetch([completion(), completion()], async (calls) => {
    const text = await analyzeMenuText({ menuText: "Pad Thai", env: localEnv });
    const photo = await imageAnalysis({ env: localEnv });
    assert.equal(text.extractionSource, "openai");
    assert.equal(photo.extractionSource, "openai-vision");
    assert.equal(calls.length, 2);
    for (const call of calls) assert.equal(call.url, "https://api.openai.com/v1/chat/completions");
  });
});

check("A malformed bridge credential never falls through to the local key", async () => {
  const invalid = { ...oldConfig, DISHKAI_LOCAL_DEV: "true", openai_free_credit_key: localKey, DISHKAI_MENU_BRIDGE_SECRET: "short" };
  await withFetch([], async (calls) => {
    assertFailure(await imageAnalysis({ env: invalid }), "IMAGE_AI_NOT_CONFIGURED", 503);
    assert.equal(calls.length, 0);
  });
});

check("The bridge takes precedence and an authentication failure does not switch routes", async () => {
  let workerCalls = 0;
  const configured = {
    ...env, ...oldConfig, DISHKAI_LOCAL_DEV: "true", openai_free_credit_key: localKey,
    DISHKAI_ENABLE_AI_FALLBACK: "true", AI: { run() { workerCalls += 1; } },
  };
  await withFetch([upstreamError(401, "invalid_api_key")], async (calls) => {
    const result = await analyzeMenuText({ menuText: "Pad Thai\nZorble Fantasia", env: configured });
    assert.equal(result.extractionSource, "local-fallback");
    assert.equal(result.aiFallbackSource, "none");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, bridgeUrl);
    assert.equal(workerCalls, 0);
  });
});

check("A text refusal preserves local metadata without generating estimates", async () => {
  await withFetch([completion(undefined, { finish_reason: "content_filter" })], async (calls) => {
    const result = await analyzeMenuText({
      menuText: "Nasi goreng\nMeteor chef surprise",
      env: { ...env, DISHKAI_ENABLE_AI_FALLBACK: "true" },
    });
    assert.equal(result.extractionSource, "local-fallback");
    assert.equal(result.aiFallbackSource, "none");
    assert.deepEqual(result.items.map((dish) => dish.matchedDishId), ["nasi-goreng", null]);
    assert.equal(calls.length, 1);
  });
});

check("Optional estimates use the same bridge, are unverified and preserve ordering", async () => {
  const card = {
    orderIndex: 2, familiarName: "Chef surprise",
    shortDescription: "A synthetic estimate. ".repeat(20).trim(),
    watchOuts: Array.from({ length: 6 }, (_, index) => "Ask staff about " + "ingredient ".repeat(9) + index),
  };
  await withFetch([
    completion([extractedItem(1, "Pad Thai"), extractedItem(2, "Meteor chef surprise")]),
    completion([], { message: { content: JSON.stringify({ cards: [card] }) } }),
  ], async (calls) => {
    const result = await imageAnalysis({ env: { ...env, ...oldConfig, DISHKAI_ENABLE_AI_FALLBACK: "true" } });
    assert.equal(result.extractionSource, "openai-vision");
    assert.equal(result.aiFallbackSource, "openai");
    assert.equal(result.aiFallbackModel, "gpt-5.4-mini");
    assert.equal(result.items[0].card.verified, true);
    assert.equal(result.items[1].matchStatus, "ai-generated");
    assert.equal(result.items[1].card.verified, false);
    assert.equal(result.items[1].card.shortDescription, card.shortDescription);
    assert.deepEqual(result.items[1].card.watchOuts, card.watchOuts);
    assert.deepEqual(calls.map((call) => call.url), [bridgeUrl, bridgeUrl]);
    assert.equal(calls[0].body.response_format.json_schema.name, "dishkai_menu_extraction");
    assert.equal(calls[1].body.response_format.json_schema.name, "dishkai_ai_fallback_cards");
    assert.equal(calls[1].body.temperature, 0.25);
    assert.ok(calls[1].body.max_completion_tokens <= 3500);
    assert.ok(!calls[1].body.messages[1].content.includes("Pad Thai"));
  });
});

check("Optional card failure keeps the unmatched result without a retry", async () => {
  await withFetch([completion([extractedItem(1, "Meteor chef surprise")]), upstreamError(502, "internal")], async (calls) => {
    const result = await imageAnalysis({ env: { ...env, DISHKAI_ENABLE_AI_FALLBACK: "true" } });
    assert.equal(result.aiFallbackSource, "none");
    assert.equal(result.items[0].matchStatus, "unmatched");
    assert.equal(calls.length, 2);
  });
});

check("Extracted text cannot be replaced with a card response", async () => {
  await withFetch([completion([], { message: { content: JSON.stringify({ cards: [] }) } })], async (calls) => {
    assertFailure(await imageAnalysis(), "AI_INVALID_RESPONSE", 502);
    assert.equal(calls.length, 1);
  });
});

const failures = [];
for (const { name, run } of cases) {
  try {
    await run();
  } catch (error) {
    failures.push({ name, message: error.message });
  }
}

console.log(JSON.stringify({ casesChecked: cases.length, failures: failures.length }, null, 2));
if (failures.length) {
  console.error("\nMenu AI regressions:");
  for (const failure of failures) console.error(`- ${failure.name}: ${failure.message}`);
  process.exitCode = 1;
}
