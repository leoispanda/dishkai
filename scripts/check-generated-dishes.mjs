import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { analyzeMenuImage, analyzeMenuText } from "../functions/_shared/menu-analysis.js";
import { verifyTicket } from "../functions/_shared/dish-ticket.js";
import { galleryIdentity } from "../functions/_shared/generated-gallery.js";
import { onRequest } from "../functions/api/generate-dish.js";
import { metadata } from "../data/internal/index.js";

const secret = "local-testing-only-bridge-placeholder";
const env = { DISHKAI_MENU_BRIDGE_SECRET: secret };
const names = [
  "Carbonara", "提拉米苏", "Chef Special Pasta", "Daily Special",
  "Lemon Quince Cloudcake", "Lemon Quince Cloudcake", "user@example.com",
  "Fries", "Fries | mystery-raw-comments", "Fries | user@example.com", "Drink", "Beer",
];
const scan = { env, progressive: true, targetLanguage: "zh" };
const input = { ...scan, menuText: names.join("\n") };
const completion = lines => {
  const items = lines.map(originalName => ({ originalName, cleanName: originalName }));
  return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ items }) } }] });
};
const refuse = () => Response.json({ choices: [{ finish_reason: "content_filter" }] });
const noGeneration = item => !item.generationTicket && !item.imageTicket;
let calls = 0;
globalThis.fetch = async () => { calls++; return completion(names); };
const text = await analyzeMenuText(input);
const photo = await analyzeMenuImage({ ...scan, image: new Blob(["fixture"], { type: "image/png" }) });
assert.equal(calls, 2, "Menu analysis must not wait for generation.");
assert.equal(text.extractionSource, "openai");
assert.equal(photo.extractionSource, "openai-vision");
for (const { items } of [text, photo]) {
  assert.deepEqual(items.map(item => item.originalName), names);
  const [carbonara, tiramisu, pasta, daily, unknown, duplicate, personal, fries, withNote, withAddress, drink, beer] = items;
  assert.equal(carbonara.matchedDishId, "carbonara");
  assert.equal(tiramisu.matchedDishId, "tiramisu");
  assert.match(pasta.card.imagePath, /chef-special-pasta\.webp$/);
  for (const item of [carbonara, tiramisu, pasta]) {
    assert.ok(item.card.imagePath && item.card.thumbPath);
    assert.ok(noGeneration(item));
  }
  assert.ok(!daily.card.imagePath && !daily.card.thumbPath && !daily.imageTicket);
  const cardJob = await verifyTicket(secret, unknown.generationTicket);
  assert.equal(cardJob.operation, "card");
  assert.equal(cardJob.dish, unknown.cleanName);
  assert.ok(!unknown.imageTicket);
  assert.deepEqual(duplicate.generationTicket, unknown.generationTicket);
  assert.ok([personal, withAddress, drink].every(noGeneration));

  assert.equal(fries.card.metadataSource, "universal-generic");
  assert.ok(!fries.generationTicket && !withNote.generationTicket);
  assert.deepEqual(fries.imageTicket, withNote.imageTicket);
  const imageJob = await verifyTicket(secret, withNote.imageTicket);
  assert.equal(imageJob.operation, "image");
  assert.equal(imageJob.dish.name, "fries");
  assert.ok(imageJob.dish.components.length);
  assert.ok(!withNote.imageTicket.payload.includes("mystery-raw-comments"));
  assert.equal((await verifyTicket(secret, beer.imageTicket)).dish.name, "beer");
}

const post = (body, origin = "https://www.dishkai.com") => onRequest({ env, request: new Request("https://www.dishkai.com/api/generate-dish", {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
}) });
const ticket = text.items[4].generationTicket;
const imageTicket = text.items[7].imageTicket;
for (const job of [ticket, imageTicket]) {
  assert.equal((await post(job, "https://other.invalid")).status, 403);
  assert.equal((await post({ ...job, payload: "anything" })).status, 403);
}
assert.equal(calls, 2, "Rejected requests must not reach the bridge.");

async function generate(job, fixture) {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://www.mapkai.com/api/dishkai/generate-dish");
    assert.deepEqual(JSON.parse(init.body), { payload: job.payload, signature: job.signature });
    return Response.json(fixture);
  };
  const response = await post({ ...job, prompt: "ignored" });
  assert.equal(response.status, 200);
  return response.json();
}
const image = await readFile(new URL("../public/assets/dishes/thumb/101001-carbonara.webp", import.meta.url), "base64");
const imageResult = await generate(imageTicket, { ok: true, image });
assert.deepEqual(imageResult, {
  ok: true, image, imageOrigin: "ai-generated", verified: false, imageSource: "generated-live", imageStored: false,
});
const estimate = familiarName => ({
  familiarName, orderVerdict: "Ask about the ingredients.", shortDescription: "A layered dessert.",
  verified: false, restaurantConfirmed: false, metadataSource: "ai-fallback", contentOrigin: "ai-generated",
});
const cards = { en: estimate("Tiramisu"), zh: estimate("提拉米苏"), nl: estimate("Tiramisu") };
const guide = await generate(ticket, { ok: true, cards, imageTicket });
const { imagePath, thumbPath } = text.items[1].card;
assert.deepEqual(guide.galleryImage, { imagePath, thumbPath });
assert.ok(!("imageTicket" in guide));
for (const lang of ["en", "zh", "nl"]) {
  assert.equal(guide.cards[lang].familiarName, cards[lang].familiarName);
  assert.equal(guide.cards[lang].verified, false, "A gallery illustration must not promote the estimate to verified knowledge.");
  assert.equal(guide.cards[lang].metadataSource, "ai-fallback");
}
const unknownNames = { en: estimate("Lemon Quince Cloudcake"), zh: estimate("柠檬榅桲云朵糕"), nl: estimate("Kweepeerwolkentaart") };
for (const labels of [{ ...cards, en: estimate("Carbonara") }, unknownNames]) {
  const fixture = { ok: true, cards: labels, imageTicket: { payload: imageTicket.payload, signature: imageTicket.signature } };
  const generated = await generate(ticket, fixture);
  const { gallery, ...forwarded } = generated.imageTicket;
  assert.deepEqual(forwarded, fixture.imageTicket, "Conflicting or missing gallery matches need the original image ticket.");
  assert.equal(generated.galleryImage, undefined);
  assert.equal(generated.guideSource, "generated-live");
  assert.equal(generated.guideStored, false);
  assert.match(gallery.id, /^[a-f0-9]{64}$/);
  assert.equal(await galleryIdentity(secret, generated.imageTicket), gallery.id);
}

globalThis.fetch = async () => refuse();
assert.ok((await analyzeMenuText(input)).items.every(noGeneration));
// An identical dish in a later, successful batch may generate an image. The
// earlier refused row must not inherit that authorization through deduplication.
const mixedNames = Array(49).fill("Fries");
let batch = 0;
globalThis.fetch = async () => ++batch === 1 ? refuse() : completion(["Fries"]);
const mixed = await analyzeMenuText({ ...scan, menuText: mixedNames.join("\n") });
assert.equal(mixed.extractionSource, "openai-local");
assert.equal(mixed.items.length, mixedNames.length);
assert.ok(mixed.items.slice(0, -1).every(noGeneration));
assert.equal((await verifyTicket(secret, mixed.items.at(-1).imageTicket)).operation, "image");

// Simulate a verified record whose illustration has not yet been imported.
const stored = metadata.dishes.find(dish => dish.id === "carbonara");
const originalPaths = { imagePath: stored.imagePath, thumbPath: stored.thumbPath };
try {
  globalThis.fetch = async () => completion(["Carbonara"]);
  stored.thumbPath = "";
  const mainOnly = await analyzeMenuText({ ...scan, menuText: "Carbonara" });
  assert.ok(noGeneration(mainOnly.items[0]), "A usable full image is enough");
  stored.imagePath = "";
  const { items: [missing] } = await analyzeMenuText({ ...scan, menuText: "Carbonara" });
  assert.equal(missing.card.verified, true);
  assert.equal(missing.card.metadataSource, "dishkai-database");
  assert.equal(missing.generationTicket, undefined);
  const job = await verifyTicket(secret, missing.imageTicket);
  assert.equal(job.operation, "image");
  assert.equal(job.dish.name, stored.names.en);
} finally {
  Object.assign(stored, originalPaths);
}
console.log("Passed text/photo gallery selection, signed guide and image jobs, duplicate dishes, privacy, origin, translation conflicts and batch refusals.");
