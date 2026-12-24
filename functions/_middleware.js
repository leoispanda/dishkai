import { privateResponseHeaders, requireSiteAccess } from "./_shared/site-access.js";

export async function onRequest(context) {
  const blocked = await requireSiteAccess(context.request, context.env);
  if (blocked) return blocked;
  // Serve the scanner shell internally so Pages cannot canonicalize /index.html
  // to / and lose the transparency route or its #data fragment.
  const url = new URL(context.request.url);
  const info = url.pathname === "/ai-transparency" || url.pathname === "/ai-transparency/";
  const response = info && ["GET", "HEAD"].includes(context.request.method)
    ? await context.env.ASSETS.fetch(new URL("/", url))
    : await context.next();
  return new Response(context.request.method === "HEAD" ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: privateResponseHeaders(response.headers),
  });
}
