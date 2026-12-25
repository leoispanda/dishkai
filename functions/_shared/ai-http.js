const ATTEMPT_TIMEOUT_MS = 45_000;
const REQUEST_BUDGET_MS = 60_000;
const MAX_RETRY_DELAY_MS = 2_000;

class MenuAiError extends Error {}

export function aiError(code, message, statusCode = 502) {
  return Object.assign(new MenuAiError(message), { code, statusCode });
}

function timeoutError() {
  return aiError("AI_REQUEST_TIMEOUT", "Menu reading took too long. Please try a cropped photo of one menu section or paste menu text.", 504);
}

function retryDelay(value) {
  let delay;
  if (value) {
    const seconds = Number(value);
    const headerDelay = Number.isFinite(seconds)
      ? Math.max(0, seconds * 1000)
      : Date.parse(value) - Date.now();
    if (Number.isFinite(headerDelay)) delay = Math.max(0, headerDelay);
  }
  return delay !== undefined ? delay + Math.random() * 100 : 500 + Math.random() * 250;
}

async function requestAttempt({ url, headers, body, providerError }, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "POST",
      redirect: "manual",
      headers,
      body,
      signal: controller.signal,
    });
    // A redirect must never receive the bridge token or menu data.
    if (response.status >= 300 && response.status < 400) {
      throw aiError("AI_SERVICE_UNAVAILABLE", "The menu reading service is unavailable. Please paste menu text instead.", 503);
    }
    // Include reading the response body in the deadline, not just HTTP headers.
    const text = await response.text();
    if (controller.signal.aborted) throw timeoutError();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      if (response.ok) throw aiError("AI_INVALID_RESPONSE", "Menu reading returned an incomplete response. Please try again or paste menu text.");
    }
    if (!response.ok) throw providerError(response, payload);
    return payload;
  } catch (error) {
    if (controller.signal.aborted || error?.name === "AbortError") throw timeoutError();
    if (error instanceof MenuAiError) throw error;
    throw aiError("AI_SERVICE_UNAVAILABLE", "The menu reading service could not be reached. Please try again or paste menu text.", 503);
  } finally {
    clearTimeout(timeout);
  }
}

// Only a confirmed rate-limit rejection can be retried. A failed connection or
// gateway error may already have incurred a model charge.
export async function requestAiJson({ url, headers, body, providerError, model, provider, deadline: phaseDeadline = Infinity }) {
  const serializedBody = JSON.stringify(body);
  const deadline = Math.min(phaseDeadline, Date.now() + REQUEST_BUDGET_MS);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) throw timeoutError();
    try {
      return await requestAttempt({ url, headers, body: serializedBody, providerError }, Math.min(ATTEMPT_TIMEOUT_MS, remainingMs));
    } catch (error) {
      const delay = retryDelay(error.retryAfter);
      const retry = Boolean(attempt === 0 && error.retryable && delay <= MAX_RETRY_DELAY_MS && Date.now() + delay < deadline);
      console.warn("DishKAI AI request failed", {
        code: error.code,
        status: error.providerStatus,
        requestId: error.providerRequestId,
        model: String(model || "").replace(/[^\w.-]/g, "").slice(0, 128),
        provider,
        retry,
      });
      if (!retry) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
