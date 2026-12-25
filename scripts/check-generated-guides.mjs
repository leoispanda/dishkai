import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { issueTicket, verifyTicket } from "../functions/_shared/dish-ticket.js";
import { onRequest } from "../functions/api/generate-dish.js";
import { metadata } from "../data/internal/index.js";

// Exercise the real card and image handler. All tickets, menu names and
// bindings are synthetic. No network, private files or deployed KV.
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
const env = { DISHKAI_MENU_BRIDGE_SECRET: secret, DISHKAI_UNMATCHED_DISHES: kv };
const image = await readFile(new URL("../public/assets/dishes/thumb/101001-carbonara.webp", import.meta.url), "base64");
const menuName = "Lemon Quince Cloudcake";
const names = { en: "Quince Cloud with Lemon", zh: "柠檬榅桲云朵糕", nl: "Kweepeerwolk met citroen" };
const origin = { contentOrigin: "ai-generated", metadataSource: "ai-fallback", verified: false };
const cardsFor = labels => Object.fromEntries(Object.entries(labels).map(([lang, familiarName]) => [lang, {
  ...origin, restaurantConfirmed: false, familiarName, orderVerdict: "Ask about the ingredients.",
  shortDescription: "A layered fruit dessert.", cuisineName: "Dessert",
  cooking: { methods: ["baked"], profile: "Light and soft." },
  composition: [{ name: "fruit", estimatedPercent: 100 }], basicTaste: ["tart"],
  distinctiveFlavorSources: ["lemon"], texture: ["soft"], watchOuts: ["egg"], dietaryNotes: ["ask staff"],
}]));
const ticket = (name = menuName) => issueTicket(secret, "card", name);
let guideCalls = 0, imageCalls = 0;
let respond;
globalThis.fetch = async (url, init) => {
  assert.equal(url, "https://www.mapkai.com/api/dishkai/generate-dish");
  const body = JSON.parse(init.body);
  assert.deepEqual(Object.keys(body).sort(), ["payload", "signature"]);
  const job = await verifyTicket(secret, body);
  if (job.operation === "image") {
    imageCalls++;
    return Response.json({ ok: true, image });
  }
  guideCalls++;
  return respond();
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

function checkGuide(guide, source, stored = true, labels = names) {
  assert.equal(guide.ok, true);
  assert.equal(guide.matchStatus, "ai-generated");
  assert.equal(guide.guideSource, source);
  assert.equal(guide.guideStored, stored);
  for (const [field, expected] of Object.entries(origin)) assert.equal(guide[field], expected);
  for (const [lang, name] of Object.entries(labels)) {
    const card = guide.cards[lang];
    assert.equal(card.familiarName, name);
    assert.ok(card.orderVerdict && card.shortDescription);
    assert.equal(card.restaurantConfirmed, false);
    for (const [field, expected] of Object.entries(origin)) assert.equal(card[field], expected);
  }
}

const first = await ticket();
const upstreamImage = await issueTicket(secret, "image", {
  name: names.en, description: "A layered fruit dessert.", components: ["fruit"], textures: ["soft"],
});
const cards = cardsFor(names);
Object.assign(cards.en, {
  originalName: menuName, cleanName: menuName, orderIndex: 721, menuText: "private-menu",
  imagePath: "private-image", thumbPath: "private-thumb", imageTicket: upstreamImage, metadataCode: "101001",
});
cards.en.cooking.raw = "private-cooking";
cards.en.composition[0].raw = "private-ingredient";
respond = () => Response.json({ ok: true, cards, imageTicket: upstreamImage, raw: "private-header" });
await post({ ...first, cacheOnly: true }, 404);
assert.equal(guideCalls, 0);
const live = await post({ ...first, prompt: "ignored" });
checkGuide(live, "generated-live");
assert.deepEqual(live.cards.en.composition, [{ name: "fruit", estimatedPercent: 100 }]);
assert.deepEqual(live.cards.en.cooking, { methods: ["baked"], profile: "Light and soft." });
assert.deepEqual(live.cards.en.watchOuts, ["egg"]);
assert.equal(live.cards.en.originalName, undefined);
assert.equal(live.cards.en.imageTicket, undefined);
assert.equal(writes, 1);
const [key] = records.keys();
assert.match(key, /^dishkai:guides:v1:[0-9a-f]{64}$/);
const saved = JSON.parse(records.get(key));
for (const lang of Object.keys(names)) {
  const card = saved.cards[lang];
  assert.equal(card.familiarName, names[lang]);
  assert.equal(card.restaurantConfirmed, false);
  for (const [field, expected] of Object.entries(origin)) assert.equal(card[field], expected);
}
for (const forbidden of [menuName, first.signature, upstreamImage.signature, "private-", "originalName",
  "cleanName", "orderIndex", "metadataCode", "imagePath", "thumbPath", "imageTicket", "signature", "payload"]) {
  assert.ok(!records.get(key).includes(forbidden), "A generated guide must not persist " + forbidden);
}
const fresh = await post(live.imageTicket);
assert.equal(fresh.imageSource, "generated-live");
assert.equal(fresh.imageStored, true);
assert.equal(imageCalls, 1);

// Normalized menu names share a guide despite a different translation on
// the bridge. Distinct card tickets must authorize fresh, usable image jobs.
respond = () => Response.json({ ok: true, cards: cardsFor({ ...names, en: "Another Quince Dessert" }) });
const repeat = await ticket(" ＬＥＭＯＮ   quince CLOUDCAKE ");
const cached = await post({ ...repeat, cacheOnly: true, imageTicket: first, cards: { en: { familiarName: "untrusted" } } });
checkGuide(cached, "generated-library");
assert.deepEqual(cached.cards, live.cards);
assert.notEqual(cached.imageTicket.payload, live.imageTicket.payload);
const authorized = await verifyTicket(secret, cached.imageTicket);
assert.equal(authorized.operation, "image");
assert.equal(authorized.dish.name, names.en);
assert.equal(cached.imageTicket.gallery.id, live.imageTicket.gallery.id);
const reused = await post(cached.imageTicket);
assert.equal(reused.imageSource, "generated-gallery");
assert.ok(reused.image === image);
checkGuide(await post(await ticket()), "generated-library");
assert.equal(guideCalls, 1);
assert.equal(imageCalls, 1);
assert.equal(writes, 2);

const now = Date.now;
let expired;
try {
  Date.now = () => now() - 3_600_000;
  expired = await ticket();
} finally { Date.now = now; }
await post({ ...expired, cacheOnly: true }, 403);
await post({ ...repeat, payload: first.payload }, 403);
await post(await ticket("user@example.com"), 403);
await post({ ...await ticket("Orange Quince Cloudcake"), cacheOnly: true }, 404);
assert.equal(guideCalls, 1);
assert.equal(writes, 2);

// Invalid records are misses, including a card falsely marked as verified.
for (const bad of ["{", JSON.stringify({ ...saved, cards: { en: saved.cards.en } }),
  JSON.stringify({ ...saved, cards: { ...saved.cards, en: { ...saved.cards.en, familiarName: "Wrong dish" } } }),
  JSON.stringify({ ...saved, cards: { ...saved.cards, zh: { ...saved.cards.zh, verified: true } } })]) {
  records.set(key, bad);
  await post({ ...await ticket(), cacheOnly: true }, 404);
}
records.set(key, JSON.stringify(saved));
assert.equal(guideCalls, 1);

// An isolated guide binding takes precedence over the shared namespace.
const isolated = { DISHKAI_MENU_BRIDGE_SECRET: secret, DISHKAI_GENERATED_GUIDES: kv };
respond = async () => {
  await new Promise(resolve => setTimeout(resolve, 15));
  return Response.json({ ok: true, cards: cardsFor(names) });
};
const variant = "Orange Quince Cloudcake";
const tickets = await Promise.all([ticket(variant), ticket(variant.toUpperCase())]);
const overlapping = await Promise.all(tickets.map(job => post(job, 200, isolated)));
assert.equal(guideCalls, 2);
assert.equal(writes, 3);
for (const guide of overlapping) assert.ok(!guide.imageTicket, "Do not grant an absent image authorization.");
const other = await post(await ticket(variant));
checkGuide(other, "generated-library");
assert.equal(other.imageTicket, undefined);
const otherKey = [...records.keys()].find(id => id.startsWith("dishkai:guides:") && id !== key);
records.set(key, records.get(otherKey));
await post({ ...await ticket(), cacheOnly: true }, 404);
records.set(key, JSON.stringify(saved));

// Simulate a new gallery import between scans. The stored guide must check
// the current assets again and prefer the newly available illustration.
const known = { en: "Tiramisu", zh: "提拉米苏", nl: "Tiramisu" };
respond = () => Response.json({ ok: true, cards: cardsFor(known), imageTicket: upstreamImage });
const special = "Layered cafe delight";
const tiramisu = metadata.dishes.find(dish => dish.id === "tiramisu");
const paths = { imagePath: tiramisu.imagePath, thumbPath: tiramisu.thumbPath };
try {
  tiramisu.imagePath = tiramisu.thumbPath = "";
  const before = await post(await ticket(special));
  checkGuide(before, "generated-live", true, known);
  assert.ok(before.imageTicket && !before.galleryImage);
} finally {
  Object.assign(tiramisu, paths);
}
const after = await post(await ticket(special));
checkGuide(after, "generated-library", true, known);
assert.deepEqual(after.galleryImage, paths);
assert.equal(after.imageTicket, undefined);
assert.equal(guideCalls, 3);
assert.equal(writes, 4);

const unavailable = { ...env, DISHKAI_GENERATED_GUIDES: {
  async get() { throw new Error("offline"); }, async put() { throw new Error("offline"); },
} };
respond = () => Response.json({ ok: true, cards: cardsFor(names) });
await post({ ...await ticket(), cacheOnly: true }, 404, unavailable);
checkGuide(await post(await ticket(), 200, unavailable), "generated-live", false);
assert.equal(writes, 4);

// Refusals, incomplete multilingual guides and false provenance never enter KV.
const failureName = "Pear Quince Cloudcake";
for (const [status, reply] of [
  [429, () => Response.json({ ok: false }, { status: 429 })],
  [422, () => Response.json({ ok: false }, { status: 422 })],
  [503, () => { throw new Error("offline"); }],
  [502, () => Response.json({ ok: false, cards: cardsFor(names) })],
  [502, () => Response.json({ ok: true, cards: { en: cards.en } })],
]) {
  respond = reply;
  await post(await ticket(failureName), status);
  assert.equal(writes, 4);
}
for (const invalid of [{ familiarName: "" }, { orderVerdict: " " }, { shortDescription: null },
  { verified: undefined }, { metadataSource: "dishkai-database" }, { contentOrigin: "stored-knowledge" },
  { restaurantConfirmed: true }, { texture: ["<script>invalid</script>"] }, { watchOuts: ["user@example.com"] },
  { composition: [{ name: "fruit", estimatedPercent: 101 }] }]) {
  const broken = cardsFor(names);
  Object.assign(broken.nl, invalid);
  respond = () => Response.json({ ok: true, cards: broken });
  await post(await ticket(failureName), 502);
  assert.equal(writes, 4);
}
respond = () => Response.json({ ok: true, cards: cardsFor(names) });
checkGuide(await post(await ticket(failureName)), "generated-live");
assert.equal(writes, 5);
// Sharing the generated text must not make two visitors race over a single
// image authorization. The full guide also survives the image payload limit.
const long = cardsFor(names);
long.en.shortDescription = "A sweet fruit dessert. ".repeat(100).trim();
respond = async () => {
  await new Promise(resolve => setTimeout(resolve, 15));
  return Response.json({ ok: true, cards: long, imageTicket: upstreamImage });
};
const before = guideCalls;
const pair = await Promise.all([ticket("Lime Quince Cloudcake"), ticket("LIME QUINCE CLOUDCAKE")]);
const [a, b] = await Promise.all(pair.map(job => post(job)));
assert.equal(guideCalls, before + 1);
assert.equal(a.cards.en.shortDescription, long.en.shortDescription);
assert.deepEqual(a.cards, b.cards);
assert.notEqual(a.imageTicket.payload, b.imageTicket.payload);
assert.equal(a.imageTicket.gallery.id, b.imageTicket.gallery.id);
for (const guide of [a, b]) assert.equal((await verifyTicket(secret, guide.imageTicket)).operation, "image");
console.log("Passed generated guide reuse, trilingual labels, privacy, gallery selection, signed access, concurrency and failure cases.");
