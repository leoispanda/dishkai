import { json } from "../_shared/http.js";
import { requireSameOrigin, checkRateLimit, readJsonBody, securityHeaders } from "../_shared/security.js";
import { verifyTicket } from "../_shared/dish-ticket.js";

export async function onRequest({ request, env }) {
  const fail = status => json({ ok: false, error: "generation_unavailable" }, status, securityHeaders());
  if (request.method !== "POST") return fail(405);
  const blocked = requireSameOrigin(request, json) || checkRateLimit(request, json, "generate-dish", 40, 60000);
  if (blocked) return blocked;
  if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) return fail(415);
  const { body, error } = await readJsonBody(request, json, 8192);
  if (error) return error;
  if (!await verifyTicket(env.DISHKAI_MENU_BRIDGE_SECRET, body)) return fail(403);
  try {
    const response = await fetch("https://www.mapkai.com/api/dishkai/generate-dish", {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(110000),
      headers: { "Content-Type": "application/json", Origin: "https://www.mapkai.com" },
      body: JSON.stringify({ payload: body.payload, signature: body.signature }),
    });
    if (!response.headers.get("Content-Type")?.includes("application/json")) return fail(502);
    return new Response(response.body, { status: response.status, headers: {
      ...securityHeaders(), "Content-Type": "application/json", "Cache-Control": "private, no-store",
    } });
  } catch { return fail(503); }
}
