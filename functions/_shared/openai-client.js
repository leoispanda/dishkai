import { aiError, requestAiJson } from "./ai-http.js";

export { aiError } from "./ai-http.js";

const CHAT_COMPLETIONS_URL = "https://api.openai.com/v1/chat/completions";
const MENU_BRIDGE_URL = "https://www.mapkai.com/api/dishkai/menu-credit";
export const MENU_MODEL = "gpt-5.4-mini";

// Production has no direct OpenAI credential. Select one target before sending
// menu data and never switch targets after a failure.
function menuConnection(env) {
  const bridge = String(env?.DISHKAI_MENU_BRIDGE_SECRET || "").trim();
  if (bridge) {
    return /^[!-~]{32,}$/.test(bridge) ? { url: MENU_BRIDGE_URL, token: bridge } : null;
  }
  if (env?.DISHKAI_LOCAL_DEV === "true") {
    const key = String(env.openai_free_credit_key || "").trim();
    if (key) return { url: CHAT_COMPLETIONS_URL, token: key };
  }
  return null;
}

export function menuAiConfigured(env) {
  return Boolean(menuConnection(env));
}

const QUOTA_CODES = new Set([
  "insufficient_quota", "billing_hard_limit_reached", "billing_not_active",
  "organization_spend_limit_exceeded", "project_spend_limit_exceeded",
  "organization_usage_limit_exceeded", "project_usage_limit_exceeded",
]);

// Keep provider error bodies out of public responses and never retry billing errors.
function providerError(response, payload) {
  const code = String(payload?.error?.code || "");
  const type = String(payload?.error?.type || "");
  let error;
  if (QUOTA_CODES.has(code) || type === "insufficient_quota") {
    error = aiError("AI_QUOTA_EXCEEDED", "Menu reading is unavailable because the AI service usage limit was reached. Please paste menu text instead.", 503);
  } else if (response.status === 429) {
    error = aiError("AI_RATE_LIMITED", "Menu reading is busy. Please wait a moment and try again.", 429);
    error.retryable = code === "rate_limit_exceeded";
  } else if (response.status === 401) {
    error = aiError("AI_AUTH_ERROR", "The menu reading service needs its API access checked. Please paste menu text instead.", 503);
  } else if ([403, 404].includes(response.status) || code === "model_not_found") {
    error = aiError("AI_MODEL_UNAVAILABLE", "The configured menu reading model is unavailable. Please paste menu text instead.", 503);
  } else if (response.status >= 500) {
    error = aiError("AI_SERVICE_UNAVAILABLE", "The menu reading service is temporarily unavailable. Please try again or paste menu text.", 503);
  } else {
    error = aiError("AI_INVALID_REQUEST", "The menu reading service could not process this request. Please try another photo or paste menu text.");
  }
  error.providerStatus = response.status;
  error.providerRequestId = String(response.headers.get("x-request-id") || "").replace(/[^\w-]/g, "").slice(0, 128);
  error.retryAfter = response.headers.get("retry-after");
  return error;
}

export async function requestOpenAiJson(body, env, deadline) {
  const connection = menuConnection(env);
  if (!connection) throw aiError("AI_PROVIDER_NOT_CONFIGURED", "Menu reading is not configured.", 503);
  const { url, token } = connection;
  return requestAiJson({
    url,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: url === MENU_BRIDGE_URL ? body : { ...body, store: false },
    model: MENU_MODEL,
    provider: "openai",
    providerError,
    deadline,
  });
}
