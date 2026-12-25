import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { issueTicket, verifyTicket } from "../functions/_shared/dish-ticket.js";
import { universalMenuItems } from "../functions/_shared/universal-menu-items.js";
import { analyzeMenuText } from "../functions/_shared/menu-analysis.js";
import { onRequest } from "../functions/api/generate-dish.js";

// No network, local data directory or deployed KV. Traverse the actual signed
// scan -> card -> image routes, including tickets freshly issued for each scan.
const secret = "local-testing-only-bridge-placeholder";
const records = new Map();
let writes = 0;
const kv = {
  async get(key, type) {
    const raw = records.get(key);
    return type === "json" ? JSON.parse(raw ?? "null") : raw;
  },
  async put(key, value) { writes++; records.set(key, value); },
};
// Exercise the gallery fallback binding independently of the guide library.
// Simulate a fresh translation on every scan, even for an identical dish.
const env = {
  DISHKAI_MENU_BRIDGE_SECRET: secret, DISHKAI_UNMATCHED_DISHES: kv,
  DISHKAI_GENERATED_GUIDES: { async get() { return null; }, async put() { throw new Error("offline"); } },
};
const image = await readFile(new URL("../public/assets/dishes/thumb/101001-carbonara.webp", import.meta.url), "base64");
let imageCalls = 0;
let imageResponse = () => Response.json({ ok: true, image });
let menuName, translatedName;
globalThis.fetch = async (url, init) => {
  if (url === "https://www.mapkai.com/api/dishkai/menu-credit") {
    const items = [{ originalName: menuName, cleanName: menuName }];
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ items }) } }] });
  }
  assert.equal(url, "https://www.mapkai.com/api/dishkai/generate-dish");
  const ticket = JSON.parse(init.body);
  assert.deepEqual(Object.keys(ticket).sort(), ["payload", "signature"]);
  const job = await verifyTicket(secret, ticket);
  if (job.operation === "image") {
    imageCalls++;
    return imageResponse();
  }
  const imageTicket = await issueTicket(secret, "image", { name: translatedName, description: "temporary description" });
  const estimate = familiarName => ({
    familiarName, orderVerdict: "Ask about the ingredients.", shortDescription: "A fruit dessert.",
    verified: false, restaurantConfirmed: false, metadataSource: "ai-fallback", contentOrigin: "ai-generated",
  });
  const cards = { en: estimate(translatedName), zh: estimate("榅桲云朵糕"), nl: estimate("Kweepeerwolkentaart") };
  return Response.json({ ok: true, cards, imageTicket });
};

async function post(body, status = 200, bindings = env) {
  const request = new Request("https://www.dishkai.com/api/generate-dish", {
    method: "POST", headers: { Origin: "https://www.dishkai.com", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const response = await onRequest({ request, env: bindings });
  assert.equal(response.status, status);
  assert.match(response.headers.get("Cache-Control"), /no-store/);
  const data = await response.json();
  if (status !== 200) assert.deepEqual(data, { ok: false, error: "generation_unavailable" });
  return data;
}

async function scan(name, translation) {
  menuName = name;
  translatedName = translation;
  const { items: [item] } = await analyzeMenuText({ env, progressive: true, menuText: name });
  if (item.imageTicket) return item.imageTicket;
  return (await post(item.generationTicket)).imageTicket;
}

function checkImage(data, source, imageStored = true) {
  assert.ok(data.image === image, "Gallery must preserve the exact WebP bytes.");
  assert.equal(data.imageOrigin, "ai-generated");
  assert.equal(data.verified, false);
  assert.equal(data.imageSource, source);
  assert.equal(data.imageStored, imageStored);
}

const first = await scan("Lemon Quince Cloudcake", "Quince Cloudcake with Lemon");
const second = await scan("ＬＥＭＯＮ   quince cloudcake", "Fluffy Quince Gateau");
assert.notEqual(first.payload, second.payload);
assert.equal(first.gallery.id, second.gallery.id);
assert.notEqual(first.gallery.proof, second.gallery.proof);
await post({ ...first, cacheOnly: true }, 404);
await post({ ...await issueTicket(secret, "card", "Unlisted"), cacheOnly: true }, 404);
assert.equal(imageCalls, 0);
checkImage(await post(first), "generated-live");
checkImage(await post({ ...second, cacheOnly: true }), "generated-gallery");
checkImage(await post(second), "generated-gallery");
assert.equal(imageCalls, 1);
assert.equal(writes, 1);
const key = "dishkai:gallery:v1:" + first.gallery.id;
assert.deepEqual([...records.keys()], [key]);
const saved = JSON.parse(records.get(key));
assert.deepEqual(Object.keys(saved).sort(), ["contentType", "createdAt", "image", "imageOrigin", "sha256", "verified"]);
assert.equal(saved.contentType, "image/webp");
assert.equal(saved.imageOrigin, "ai-generated");
assert.equal(saved.verified, false);
assert.ok(saved.createdAt > 0 && saved.createdAt <= Date.now());
assert.ok(saved.image === image);
assert.equal(saved.sha256, createHash("sha256").update(Buffer.from(image, "base64")).digest("hex"));

// A translated label alone must never conflate two different menu variants.
const variant = await scan("Orange Quince Cloudcake", "Fluffy Quince Gateau");
assert.notEqual(variant.gallery.id, first.gallery.id);
await post({ ...variant, gallery: first.gallery }, 403);
await post({ ...second, gallery: first.gallery }, 403);
await post({ ...variant, gallery: { ...variant.gallery, id: first.gallery.id } }, 403);
await post({ ...first, gallery: { ...first.gallery, proof: "A".repeat(44) } }, 403);
await post(await issueTicket(secret, "image", { name: "user@example.com" }), 403);
assert.equal(imageCalls, 1);
checkImage(await post(variant), "generated-live");
assert.equal(records.size, 2);

// Existing guides have no translation step. Coalesce only overlapping jobs
// for the same stored variant, using a barrier to ensure both reads miss.
for (const guide of universalMenuItems) {
  const aliases = (guide.illustrationAliases || []).flat();
  assert.equal(aliases.length, new Set(aliases).size);
  assert.ok(aliases.every(name => guide.aliases.includes(name)));
}
const fries = await scan("Fries");
const moreFries = await scan("FRIES");
assert.notEqual(fries.payload, moreFries.payload);
let release;
const barrier = new Promise(resolve => { release = resolve; });
let waiting = 0;
const concurrent = { ...env, DISHKAI_GENERATED_IMAGES: { ...kv, async get() {
  if (++waiting === 2) release();
  await barrier;
  return null;
} } };
const both = await Promise.all([post(fries, 200, concurrent), post(moreFries, 200, concurrent)]);
for (const data of both) checkImage(data, "generated-live");
checkImage(await post(await scan("Fries")), "generated-gallery");
checkImage(await post(await scan("French fries")), "generated-gallery");
checkImage(await post(await scan("Friet")), "generated-gallery");
const { gallery: omitted, ...stripped } = fries;
assert.ok(omitted);
await post({ ...stripped, cacheOnly: true }, 404);
await post({ ...fries, gallery: first.gallery, cacheOnly: true }, 403);
assert.notEqual((await scan("Loaded fries")).gallery.id, fries.gallery.id);
assert.equal(imageCalls, 3);
assert.equal(writes, 3);
checkImage(await post(await scan("Sweet potato fries")), "generated-live");
assert.equal(imageCalls, 4);
assert.equal(records.size, 4);

// Corrupt, mislabeled and inaccessible entries are never served, and a
// cache-only lookup cannot spend a generation request on a miss.
for (const bad of ["{", JSON.stringify({ ...saved, verified: true }), JSON.stringify({ ...saved, sha256: "wrong" }),
  JSON.stringify({ ...saved, image: image.slice(0, -4) })]) {
  records.set(key, bad);
  await post({ ...first, cacheOnly: true }, 404);
}
assert.equal(imageCalls, 4);
checkImage(await post(first), "generated-live");
checkImage(await post(second), "generated-gallery");
assert.equal(writes, 5);
const unavailable = { ...env, DISHKAI_GENERATED_IMAGES: {
  async get() { throw new Error("offline"); }, async put() { throw new Error("offline"); },
} };
await post({ ...first, cacheOnly: true }, 404, unavailable);
checkImage(await post(first, 200, unavailable), "generated-live", false);
assert.equal(imageCalls, 6);
records.delete(key);
for (const [status, respond] of [
  [429, () => Response.json({ ok: false }, { status: 429 })],
  [503, () => { throw new Error("network unavailable"); }],
  [502, () => Response.json({ ok: false, image })],
  [502, () => Response.json({ ok: true, image: image.slice(0, -4) })],
  [502, () => Response.json({ ok: true, image: "invalid" })],
]) {
  imageResponse = respond;
  await post(first, status);
  assert.ok(!records.has(key));
  assert.equal(writes, 5);
}
imageResponse = () => Response.json({ ok: true, image });
checkImage(await post(first), "generated-live");
assert.equal(writes, 6, "A failed job must leave the queue available for a later successful scan.");
console.log("Passed generated gallery reuse, variants, concurrency, integrity, privacy, cache-only, storage outage and provider error checks.");
