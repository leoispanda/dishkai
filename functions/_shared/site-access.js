import { json } from "./http.js";
import { hasValidSession, requirePrivateSession, securityHeaders } from "./security.js";

const MENU_ASSETS = new Set([
  "/", "/index.html", "/script.js", "/styles.css", "/ai-transparency", "/ai-transparency/",
  "/assets/brand/dishkai-cloche-logo.svg",
]);
const MENU_ENDPOINTS = new Set(["/api/analyze-menu-text", "/api/analyze-menu-image", "/api/analyze-menu", "/api/generate-dish"]);
const DISH_IMAGE = /^\/assets\/dishes\/(?:(?:main|thumb)\/[0-9]{6}-[a-z0-9_-]+|fallback\/chef-special-pasta(?:-thumb)?)\.webp$/i;
const PUBLIC_AUTH_METHODS = new Map([
  ["/api/private-login", new Set(["POST"])],
  ["/api/private-status", new Set(["GET", "HEAD"])],
  ["/api/private-logout", new Set(["POST"])],
]);

export function isPublicRequest(request) {
  const path = new URL(request.url).pathname;
  return (["GET", "HEAD"].includes(request.method) && (MENU_ASSETS.has(path) || DISH_IMAGE.test(path)))
    || (request.method === "POST" && MENU_ENDPOINTS.has(path))
    || Boolean(PUBLIC_AUTH_METHODS.get(path)?.has(request.method));
}

export function privateResponseHeaders(headers = {}) {
  const result = new Headers(headers);
  for (const [name, value] of Object.entries(securityHeaders())) result.set(name, value);
  result.set("Cache-Control", "private, no-store");
  result.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  const vary = result.get("Vary");
  if (!vary?.split(",").some((part) => part.trim().toLowerCase() === "cookie")) {
    result.set("Vary", vary ? `${vary}, Cookie` : "Cookie");
  }
  return result;
}

export async function requireSiteAccess(request, env) {
  if (["GET", "HEAD"].includes(request.method) && /^\/login(?:\.html|\/)?$/.test(new URL(request.url).pathname)) {
    return new Response(null, { status: 302, headers: privateResponseHeaders({ Location: "/" }) });
  }
  if (isPublicRequest(request)) return null;
  if (await hasValidSession(request, env)) return null;
  const path = new URL(request.url).pathname;
  if (path === "/api" || path.startsWith("/api/") || !["GET", "HEAD"].includes(request.method)) {
    const response = await requirePrivateSession(request, env, json);
    return new Response(request.method === "HEAD" ? null : response.body, {
      status: response.status,
      headers: privateResponseHeaders(response.headers),
    });
  }
  return new Response(null, { status: 404, headers: privateResponseHeaders() });
}
