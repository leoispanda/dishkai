import assert from "node:assert/strict";
import { access, mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { localDishGallery, localDishGuides } from "./local-dish-gallery.mjs";
import { createSessionCookie, hasValidSession } from "../functions/_shared/security.js";
import { isPublicRequest, requireSiteAccess } from "../functions/_shared/site-access.js";
import { onRequest as middleware } from "../functions/_middleware.js";
import { onRequestPost as login } from "../functions/api/private-login.js";
import { onRequestPost as logout } from "../functions/api/private-logout.js";
import { onRequestGet as status } from "../functions/api/private-status.js";
import { onRequestPost as analyzeText } from "../functions/api/analyze-menu-text.js";
import { onRequestPost as analyzeLegacyText } from "../functions/api/analyze-menu.js";
import { onRequestPost as analyzeImage } from "../functions/api/analyze-menu-image.js";
import { onRequest as unknownApi } from "../functions/api/[[path]].js";

// All passwords, sessions and inputs below are synthetic. The only HTTP calls are loopback.
const env = { DISHKAI_PRIVATE_ACCESS_CODE: "synthetic-private-password", DISHKAI_SESSION_SECRET: "synthetic-session-signing-secret" };
const cases = [];
function check(name, run) { cases.push({ name, run }); }
function request(path, options = {}) { return new Request(`https://dishkai.test${path}`, options); }
function cookieHeader(cookie) { return cookie.split(";")[0]; }
function signedCookie(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", env.DISHKAI_SESSION_SECRET).update(encoded).digest("base64url");
  return `dishkai_session=${encoded}.${signature}`;
}
const cookie = cookieHeader(await createSessionCookie(env));
const sharedSessionPayload = { sub: "leo-cindy", exp: Math.floor(Date.now() / 1000) + 3600 };
const sharedSessionCookie = signedCookie(sharedSessionPayload);
const fixtureDigest = "d".repeat(64);
const privateDishPaths = ["generated-dishes", "generated-guides"].map(folder => `/data/private/${folder}/${fixtureDigest}.json`);
const publicDemoPaths = ["/demo-data.js", "/assets/demo/carbonara.webp", "/assets/demo/margherita-pizza.webp", "/assets/demo/tiramisu.webp"];

check("password login validates server-side and keeps credentials out of responses", async () => {
  const wrong = await login({ env, request: request("/api/private-login", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accessCode: "wrong" }),
  }) });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.headers.get("Set-Cookie"), null);
  const correct = await login({ env, request: request("/api/private-login", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "https://dishkai.test" },
    body: JSON.stringify({ accessCode: env.DISHKAI_PRIVATE_ACCESS_CODE }),
  }) });
  assert.equal(correct.status, 200);
  const issued = correct.headers.get("Set-Cookie");
  assert.match(issued, /HttpOnly/);
  assert.match(issued, /Secure/);
  assert.match(issued, /SameSite=Lax/);
  assert.match(issued, /Max-Age=604800/);
  assert.equal(issued.includes(env.DISHKAI_PRIVATE_ACCESS_CODE), false);
  assert.equal(issued.includes(env.DISHKAI_SESSION_SECRET), false);
  assert.equal(await hasValidSession(request("/", { headers: { Cookie: cookieHeader(issued) } }), env), true);
  assert.deepEqual(await correct.json(), { ok: true });
});

check("tampered, malformed and expired sessions cannot enter owner tools", async () => {
  const tampered = cookie.slice(0, -1) + (cookie.endsWith("A") ? "B" : "A");
  for (const value of [tampered, "dishkai_session=malformed", "dishkai_session=a.b.c"]) {
    assert.equal(await hasValidSession(request("/", { headers: { Cookie: value } }), env), false);
    assert.equal((await requireSiteAccess(request("/data/internal/file.js", { headers: { Cookie: value } }), env)).status, 404);
  }
  const originalNow = Date.now;
  let expired;
  try {
    Date.now = () => originalNow() - 8 * 24 * 60 * 60 * 1000;
    expired = cookieHeader(await createSessionCookie(env));
  } finally { Date.now = originalNow; }
  assert.equal(await hasValidSession(request("/", { headers: { Cookie: expired } }), env), false);
});

check("earlier shared sessions are refused even when their signature and expiry are valid", async () => {
  const signature = sharedSessionCookie.split(".")[1];
  const encoded = sharedSessionCookie.slice("dishkai_session=".length).split(".")[0];
  assert.equal(signature, createHmac("sha256", env.DISHKAI_SESSION_SECRET).update(encoded).digest("base64url"));
  assert.ok(sharedSessionPayload.exp > Math.floor(Date.now() / 1000));
  for (const payload of [sharedSessionPayload,
    { ...sharedSessionPayload, sub: "dishkai-owner" },
    { ...sharedSessionPayload, sub: "dishkai-owner", version: 1 },
    { ...sharedSessionPayload, version: 2 }]) {
    const headers = { Cookie: signedCookie(payload) };
    assert.equal(await hasValidSession(request("/", { headers }), env), false);
    assert.equal((await requireSiteAccess(request("/data/internal/file.js", { headers }), env)).status, 404);
    assert.equal((await requireSiteAccess(request("/api/unmatched-dishes", { method: "DELETE", headers }), env)).status, 401);
    const privateStatus = await status({ env, request: request("/api/private-status", { headers }) });
    assert.equal((await privateStatus.json()).authenticated, false);
  }
  assert.equal(await hasValidSession(request("/", { headers: { Cookie: cookie } }), env), true);
});

check("missing either secret closes protected pages and APIs even with a previously valid cookie", async () => {
  for (const key of Object.keys(env)) {
    const incomplete = { ...env };
    delete incomplete[key];
    const headers = { Cookie: cookie };
    assert.equal(await hasValidSession(request("/", { headers }), incomplete), false);
    assert.equal((await requireSiteAccess(request("/data/internal/file.js", { headers }), incomplete)).status, 404);
    assert.equal((await requireSiteAccess(request("/api/unmatched-dishes", { method: "DELETE", headers }), incomplete)).status, 503);
    const response = await login({ env: incomplete, request: request("/api/private-login", { method: "POST" }) });
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "PRIVATE_ACCESS_CONFIG_ERROR");
  }
});

check("only menu assets, rendered WebPs and scan endpoints are public", async () => {
  for (const path of ["/", "/index.html", "/script.js", "/styles.css", "/ai-transparency", "/assets/brand/dishkai-cloche-logo.svg", "/assets/dishes/main/101001-carbonara.webp", "/assets/dishes/thumb/101001-carbonara.webp"]) {
    for (const method of ["GET", "HEAD"]) assert.equal(await requireSiteAccess(request(path, { method }), {}), null);
    assert.equal(isPublicRequest(request(path, { method: "POST" })), false);
  }
  for (const path of ["/assets/dishes/main/foo.webp", "/assets/dishes/raw/101001.png", "/data/internal/dishes.js", ...privateDishPaths, "/login.js", "/demo-data.js"]) {
    for (const method of ["GET", "HEAD"]) assert.equal((await requireSiteAccess(request(path, { method }), env)).status, 404);
  }
  for (const path of ["/login", "/login.html", "/login/"]) {
    const response = await requireSiteAccess(request(path), env);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("Location"), "/");
  }
});

check("transparency uses the public shell without redirecting the browser", async () => {
  for (const path of ["/ai-transparency", "/ai-transparency/"]) {
    const response = await middleware({
      request: request(path),
      env: { ASSETS: { fetch: async url => {
        assert.equal(url.href, "https://dishkai.test/");
        return new Response("menu shell");
      } } },
      next: () => assert.fail("Do not forward to the old redirect"),
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Location"), null);
    assert.equal(await response.text(), "menu shell");
  }
});

check("unauthenticated APIs and preflight requests return JSON without forwarding", async () => {
  for (const method of ["GET", "POST", "OPTIONS", "HEAD"]) {
    let forwarded = false;
    const response = await middleware({
      request: request("/api/unmatched-dishes", { method }), env,
      next: () => { forwarded = true; throw new Error("Protected request must not be forwarded"); },
    });
    assert.equal(forwarded, false);
    assert.equal(response.status, 401);
    assert.match(response.headers.get("Content-Type"), /application\/json/);
    assert.match(response.headers.get("Cache-Control"), /no-store/);
    if (method === "HEAD") assert.equal(await response.text(), "");
    else assert.equal((await response.json()).error, "PRIVATE_ACCESS_REQUIRED");
  }
});

check("authenticated middleware forwards content with private no-store cache semantics", async () => {
  let forwarded = 0;
  const response = await middleware({
    request: request("/data/internal/example.json", { headers: { Cookie: cookie } }), env,
    next: async () => {
      forwarded += 1;
      return new Response("synthetic private content", { headers: { "Cache-Control": "public, max-age=86400", Vary: "Accept-Encoding" } });
    },
  });
  assert.equal(forwarded, 1);
  assert.equal(await response.text(), "synthetic private content");
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.match(response.headers.get("Vary"), /Cookie/);
  const head = await middleware({ request: request("/index.html", { method: "HEAD", headers: { Cookie: cookie } }), env,
    next: async () => new Response("synthetic private content") });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});

check("login and logout reject cross-origin browser mutations", async () => {
  for (const endpoint of [login, logout]) {
    const response = await endpoint({ env, request: request("/api/private-login", {
      method: "POST", headers: { Origin: "https://other.test", "Content-Type": "application/json" },
      body: JSON.stringify({ accessCode: env.DISHKAI_PRIVATE_ACCESS_CODE }),
    }) });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("Set-Cookie"), null);
  }
  const locked = await logout({ env, request: request("/api/private-logout", { method: "POST" }) });
  assert.equal(locked.status, 200);
  assert.match(locked.headers.get("Set-Cookie"), /Max-Age=0/);
});

check("public session status declares configuration without exposing any secret", async () => {
  const locked = await status({ env, request: request("/api/private-status") });
  assert.deepEqual(await locked.json(), { ok: true, configured: true, authenticated: false });
  const unlocked = await status({ env, request: request("/api/private-status", { headers: { Cookie: cookie } }) });
  assert.equal((await unlocked.json()).authenticated, true);
  const missing = await status({ env: {}, request: request("/api/private-status") });
  assert.deepEqual(await missing.json(), { ok: true, configured: false, authenticated: false });
});

check("public menu handlers accept anonymous requests and reject foreign origins", async () => {
  for (const [route, handler] of [["analyze-menu", analyzeLegacyText], ["analyze-menu-text", analyzeText], ["analyze-menu-image", analyzeImage]]) {
    const path = "/api/" + route;
    assert.equal(await requireSiteAccess(request(path, { method: "POST" }), {}), null);
    const foreign = request(path, { method: "POST", headers: { Origin: "https://other.test" } });
    assert.equal((await handler({ request: foreign, env: {} })).status, 403);
    const image = route.endsWith("image");
    const body = image ? new FormData() : JSON.stringify({ menuText: "Pad Thai" });
    if (image) body.set("image", new Blob(["fixture"], { type: "image/png" }), "menu.png");
    const res = await handler({ request: request(path, { method: "POST", body }), env: {} });
    if (image) assert.equal((await res.json()).error, "IMAGE_AI_NOT_CONFIGURED");
    else assert.equal((await res.json()).items[0].matchedDishId, "pad-thai");
  }
});

check("Pages invocation rules do not exempt any protected static files", async () => {
  const rules = JSON.parse(await readFile(new URL("../public/_routes.json", import.meta.url), "utf8"));
  assert.equal(rules.version, 1);
  assert.deepEqual(rules.include, ["/*"]);
  assert.deepEqual(rules.exclude, []);
});

check("retired PDC endpoint and supporting modules are absent from the deployed Functions", async () => {
  for (const path of ["functions/api/pdc-round.js", "functions/_shared/pdc-engine.js", "functions/_shared/pdc-agents.js", "functions/_shared/pdc-teams.js", "functions/_shared/pdc-provider.js"]) {
    await assert.rejects(access(new URL(`../${path}`, import.meta.url)), { code: "ENOENT" }, path);
  }
});

check("unknown API catch-all requires a session and returns JSON 404 without parsing input or using AI", async () => {
  for (const headers of [{}, { Cookie: cookie }]) {
    const unknownRequest = request("/api/pdc-round", { method: "POST", headers, body: "must not be parsed" });
    for (const method of ["json", "text", "formData"]) {
      unknownRequest[method] = () => { throw new Error("Retired requests must not be parsed"); };
    }
    let aiCalled = false;
    const response = await unknownApi({
      request: unknownRequest,
      env: { ...env, AI: { run: () => { aiCalled = true; throw new Error("No retired model calls"); } } },
      waitUntil: () => { throw new Error("No retired background work"); },
    });
    assert.equal(response.status, headers.Cookie ? 404 : 401);
    assert.match(response.headers.get("Content-Type"), /application\/json/);
    assert.match(response.headers.get("Cache-Control"), /no-store/);
    const body = await response.json();
    assert.equal(body.error, headers.Cookie ? "NOT_FOUND" : "PRIVATE_ACCESS_REQUIRED");
    assert.equal(aiCalled, false);
  }
});

async function startLocalServer(root) {
  const portFinder = createServer();
  await new Promise((resolve, reject) => { portFinder.once("error", reject); portFinder.listen(0, "127.0.0.1", resolve); });
  const port = portFinder.address().port;
  await new Promise((resolve) => portFinder.close(resolve));
  const child = spawn(process.execPath, [fileURLToPath(new URL("../server.js", import.meta.url))], {
    cwd: root,
    env: { HOST: "127.0.0.1", PORT: String(port), ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Local auth test server startup timed out")), 5000);
      child.once("error", (error) => { clearTimeout(timer); reject(error); });
      child.once("exit", () => { clearTimeout(timer); reject(new Error("Local auth test server exited before startup")); });
      child.stdout.on("data", (data) => { if (data.toString().includes("DishKAI running")) { clearTimeout(timer); resolve(); } });
    });
  } catch (error) { child.kill(); throw error; }
  return {
    origin: `http://127.0.0.1:${port}`,
    stop: () => new Promise((resolve) => { child.once("exit", resolve); child.kill(); }),
  };
}

check("local public menu works without credentials while owner data stays closed", async () => {
  // Keep the entire private data tree disposable, even when analysis reads the local stores.
  const root = await mkdtemp(fileURLToPath(new URL("../.dishkai-access-test-", import.meta.url)));
  let server;
  try {
    await symlink(fileURLToPath(new URL("../public", import.meta.url)), join(root, "public"));
    await localDishGallery(root).put(`dishkai:gallery:v1:${fixtureDigest}`, JSON.stringify({ image: "synthetic-image" }));
    await localDishGuides(root).put(`dishkai:guides:v1:${fixtureDigest}`, JSON.stringify({ description: "Synthetic dish" }));
    server = await startLocalServer(root);
    const fetchLocal = (path, options = {}) => fetch(server.origin + path, { redirect: "manual", ...options });
    for (const path of ["/", "/index.html", "/script.js", "/styles.css", "/ai-transparency", "/assets/dishes/thumb/101001-carbonara.webp"]) {
      assert.equal((await fetchLocal(path)).status, 200, path);
    }
    assert.equal((await fetchLocal("/login")).headers.get("Location"), "/");
    assert.equal((await fetchLocal("/api/unmatched-dishes")).status, 401);
    assert.equal((await fetchLocal("/data/internal/file.js")).status, 404);
    for (const path of privateDishPaths) {
      for (const method of ["GET", "HEAD"]) assert.equal((await fetchLocal(path, { method })).status, 404, path);
    }
    assert.equal((await fetchLocal("/api/analyze-menu-text", { method: "OPTIONS" })).status, 401);
    const loggedIn = await fetchLocal("/api/private-login", { method: "POST",
      headers: { "Content-Type": "application/json", Origin: server.origin }, body: JSON.stringify({ accessCode: env.DISHKAI_PRIVATE_ACCESS_CODE }) });
    assert.equal(loggedIn.status, 200);
    const localCookie = cookieHeader(loggedIn.headers.get("Set-Cookie"));
    const retiredPdc = await fetchLocal("/api/pdc-round", { method: "POST", headers: { Cookie: localCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Retired synthetic request" }) });
    assert.ok([404, 410].includes(retiredPdc.status), "Authenticated callers cannot execute the retired PDC endpoint.");
    const unlocked = await fetchLocal("/", { headers: { Cookie: localCookie } });
    assert.equal(unlocked.status, 200);
    assert.match(await unlocked.text(), /id="menuForm"/);
    assert.equal(unlocked.headers.get("Cache-Control"), "private, no-store");
    const analyzed = await fetchLocal("/api/analyze-menu-text", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ menuText: "Zorble Fantasia" }) });
    assert.equal(analyzed.status, 200);
    assert.equal((await analyzed.json()).items.length, 1);
    const invalidOrigin = await fetchLocal("/api/analyze-menu-text", { method: "POST", headers: { Cookie: localCookie, Origin: "https://other.test" } });
    assert.equal(invalidOrigin.status, 403);
  } finally {
    await server?.stop();
    await rm(root, { recursive: true });
  }
});

for (const { name, run } of cases) {
  await run();
  console.log(`PASS ${name}`);
}
console.log(`Private access checks passed (${cases.length} cases; synthetic credentials, loopback HTTP only).`);
