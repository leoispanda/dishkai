import { json } from "../_shared/http.js";
import { requireSameOrigin, checkRateLimit, readJsonBody, securityHeaders } from "../_shared/security.js";
import { verifyTicket } from "../_shared/dish-ticket.js";
import { getOrGenerateGuide } from "../_shared/generated-guides.js";
import { galleryIdentity, getOrGenerateImage } from "../_shared/generated-gallery.js";

async function generate({ payload, signature }) {
  const response = await fetch("https://www.mapkai.com/api/dishkai/generate-dish", {
    method: "POST", redirect: "manual", signal: AbortSignal.timeout(110000),
    headers: { "Content-Type": "application/json", Origin: "https://www.mapkai.com" },
    body: JSON.stringify({ payload, signature }),
  });
  if (!response.ok) return { status: response.status >= 400 ? response.status : 502 };
  if (!response.headers.get("Content-Type")?.includes("application/json")) return { status: 502 };
  return { status: 200, data: await response.json() };
}

export async function onRequest({ request, env }) {
  const fail = status => json({ ok: false, error: "generation_unavailable" }, status, securityHeaders());
  if (request.method !== "POST") return fail(405);
  const blocked = requireSameOrigin(request, json) || checkRateLimit(request, json, "generate-dish", 40, 60000);
  if (blocked) return blocked;
  if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) return fail(415);
  const { body, error } = await readJsonBody(request, json, 8192);
  if (error) return error;
  const secret = env.DISHKAI_MENU_BRIDGE_SECRET;
  const job = await verifyTicket(secret, body);
  if (!job) return fail(403);
  try {
    const image = job.operation === "image";
    const id = image ? await galleryIdentity(secret, body, job.dish) : job.dish;
    if (!id) return fail(403);
    const resolve = image ? getOrGenerateImage : getOrGenerateGuide;
    const { status, data } = await resolve(env, id, body.cacheOnly === true, () => generate(body));
    return data ? json(data, status, securityHeaders()) : fail(status);
  } catch { return fail(503); }
}
