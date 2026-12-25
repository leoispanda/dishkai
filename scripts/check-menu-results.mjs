import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { analyzeMenuText } from "../functions/_shared/menu-analysis.js";

const script = await readFile(new URL("../script.js", import.meta.url), "utf8");
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
assert.doesNotMatch(html, /<textarea[^>]*maxlength/i);
const binding = script.indexOf('\ndocument.querySelectorAll("[data-ui-lang]")');
assert.ok(binding > 0);
const nodes = {};
const node = selector => nodes[selector] ||= {
  value: "", innerHTML: "", querySelector: () => null, setAttribute() {},
  insertAdjacentHTML(_, text) { this.innerHTML += text; },
  scrollIntoView() { this.scrolls = (this.scrolls || 0) + 1; },
};
node("#targetLanguage").value = "zh";
const requests = [];
const generated = [];
const revoked = [];
const blobs = new Map();
let paused = true;
let generate;
const context = vm.createContext({
  AbortController, Blob, atob, URL: {
    createObjectURL(blob) {
      const src = URL.createObjectURL(blob);
      blobs.set(src, blob);
      return src;
    },
    revokeObjectURL(src) { blobs.delete(src); revoked.push(src); URL.revokeObjectURL(src); },
  },
  document: { querySelector: node }, window: { setTimeout, clearTimeout },
  fetch: async (url, options) => {
    const body = JSON.parse(options.body);
    if (url === "/api/generate-dish") {
      generated.push(body.signature);
      return generate(body, options.signal);
    }
    assert.equal(url, "/api/analyze-menu-text");
    assert.ok(Buffer.byteLength(options.body) < 65536);
    assert.equal(body.contributeUnknownDishes, false);
    requests.push(body.menuText);
    if (paused && requests.length === 2) {
      paused = false;
      throw new TypeError("Offline");
    }
    const result = await analyzeMenuText({ ...body, progressive: true, env: {} });
    for (const item of result.items) {
      if (item.matchStatus === "matched") item.imageTicket = { signature: "never-redraw" };
      if (item.matchStatus === "universal") item.imageTicket = { signature: item.cleanName };
      if (item.matchStatus === "unmatched") item.generationTicket = { signature: item.cleanName + requests.length };
    }
    return Response.json(result);
  },
});
vm.runInContext(script.slice(0, binding) + `
  globalThis.app = {
    submit: () => submitMenu(analyzeText),
    resume: () => submitMenu(() => readTextParts(latestResult.interrupted), true),
    select: value => { expandedOrderIndex = value; },
    current: () => latestResult, textBatches, localizedDish, renderKnowledgeCardMarkup,
    safeImagePath, menuRowMarkup, isAiGeneratedImage, translations,
    setLanguage: lang => { uiLang = lang; },
  };
`, context);
const app = context.app;
const flush = () => new Promise(resolve => setImmediate(resolve));
const photo = await readFile(new URL("../public/assets/dishes/thumb/101001-carbonara.webp", import.meta.url), "base64");
const gallery = { imagePath: "/assets/dishes/main/101001-carbonara.webp", thumbPath: "/assets/dishes/thumb/101001-carbonara.webp" };
const cards = Object.fromEntries(["en", "zh", "nl"].map(lang => [lang, {
  familiarName: lang, metadataSource: "ai-fallback", verified: false,
}]));

const oversized = "菜名🍜".repeat(9000);
const parts = app.textBatches(oversized);
assert.equal(parts.join(""), oversized);
assert.ok(parts.every(part => Buffer.byteLength(JSON.stringify(part)) < 64512 && !/[\uD800-\uDBFF]$/.test(part)));
const long = Array.from({ length: 112 }, (_, i) => "Pad Thai " + i + " " + "长".repeat(220));
long[0] = "Quince Cloudcake";
long[1] = "Carbonara";
long[2] = "Fries";
long[3] = "Steak";
long[4] = "Lamb";
long[5] = "Unknown local name";
long[111] = long[0];
node("#menuText").value = long.join("\n");
assert.ok(Buffer.byteLength(node("#menuText").value) > 65536);
let finishImage;
const holdImage = new Promise(resolve => { finishImage = resolve; });
generate = async ({ signature }) => {
  if (signature.startsWith("Quince")) return Response.json({ ok: true, cards, imageTicket: { signature: "Cloudcake" } });
  if (signature.startsWith("Unknown")) return Response.json({ ok: true, cards, galleryImage: gallery });
  if (signature === "Fries") await holdImage;
  if (signature === "Steak") return Response.json({ ok: false }, { status: 503 });
  return Response.json({
    ok: true, image: photo, imageOrigin: "ai-generated",
    imageSource: signature === "Fries" ? "generated-gallery" : "generated-live",
    label: '</text><script>alert(1)</script>', svg: '<svg onload="alert(1)"/>',
  });
};
await app.submit();
await flush();
assert.ok(app.current().interrupted);
assert.equal(node("#resumeScan").hidden, false);
assert.equal(node("#visual-menu").hidden, false);
assert.equal(app.current().items[0].generation, "drawing");
assert.equal(app.current().items[1].card.imagePath, gallery.imagePath);
assert.equal(app.current().items[2].card.metadataSource, "universal-generic");
assert.equal(app.current().items[5].illustration.thumbPath, gallery.thumbPath);
assert.equal(app.current().items[5].card.verified, false);
assert.equal(generated.includes("never-redraw"), false);
app.select(5);
finishImage();
await flush();
assert.deepEqual(generated.slice(2), ["Fries", "Lamb", "Steak", "Cloudcake"], "Open dish gets priority and a failed image does not stall the queue");
await app.resume();
await flush();
const items = app.current().items;
assert.equal(node("#resumeScan").hidden, true);
assert.equal(node("#visual-menu").scrolls, 1);
assert.deepEqual(Array.from(items, item => item.originalName), long);
assert.ok(items.every((item, index) => item.orderIndex === index + 1));
assert.equal(requests[1], requests[2]);
assert.deepEqual(requests.filter((_, i) => i !== 1).join("\n"), long.join("\n"));
assert.equal(items[3].generation, "noImage");
assert.equal(items[0].illustration.imagePath, items.at(-1).illustration.imagePath);
assert.equal(generated.filter(name => name.startsWith("Quince")).length, 1);
for (const [item, source] of [[items[0], "generated-live"], [items[2], "generated-gallery"]]) {
  const picture = item.illustration;
  assert.equal(picture.imageSource, source);
  assert.equal(picture.imageOrigin, "ai-generated");
  assert.equal(picture.imagePath, picture.thumbPath);
  assert.ok(app.isAiGeneratedImage({ imageOrigin: "none" }, picture.imagePath));
  const blob = blobs.get(picture.imagePath);
  assert.equal(blob.type, "image/svg+xml");
  const svg = await blob.text();
  assert.match(svg, /<title>[^<]*AI-generated illustration<\/title>/);
  assert.match(svg, /<text [^>]+>AI<\/text>/);
  assert.doesNotMatch(svg, /<script|onload|Quince|Fries/);
  const embedded = svg.match(/href="data:image\/webp;base64,([^"]+)"/)?.[1];
  assert.deepEqual(Buffer.from(embedded, "base64"), Buffer.from(photo, "base64"), "Keep upstream WebP bytes intact");
}
for (const lang of ["zh", "nl", "en"]) {
  app.setLanguage(lang);
  const words = app.translations[lang];
  for (const item of [items[0], items[2], items[5]]) {
    const localized = app.localizedDish(item, lang, "zh");
    const row = app.menuRowMarkup(localized);
    const detail = app.renderKnowledgeCardMarkup(localized);
    assert.equal(localized.card.imageOrigin, "ai-generated");
    assert.equal(localized.card.imageSource, item.illustration.imageSource);
    assert.match(row, /thumbnail-provenance-label[^>]+>AI<\/span>/);
    assert.ok(row.includes('aria-label="' + words.aiGeneratedImageLabel + '"'));
    assert.ok(detail.includes("image-provenance-label") && detail.includes(words.aiGeneratedImageLabel));
    assert.ok(detail.includes(words.aiImageLabel));
  }
  const match = app.localizedDish(items[1], lang, "zh");
  assert.equal(match.card.imagePath, gallery.imagePath);
  assert.equal(match.card.metadataSource, "dishkai-database");
  const estimate = app.localizedDish(items[0], lang, "zh");
  assert.equal(estimate.card.familiarName, lang);
  assert.equal(estimate.card.verified, false);
  assert.ok(app.renderKnowledgeCardMarkup(estimate).includes("image-provenance-label"));
  assert.equal(app.localizedDish(items[2], lang, "zh").card.metadataSource, "universal-generic");
}
assert.equal(app.safeImagePath("blob:unrelated"), "");
assert.equal(app.safeImagePath("data:image/svg+xml,<svg/>"), "");
const oldImage = items[0].illustration.imagePath;
let release;
let previousSignal;
generate = (_, signal) => {
  previousSignal = signal;
  return new Promise(resolve => { release = resolve; });
};
node("#menuText").value = "Fries";
await app.submit();
assert.ok(revoked.includes(oldImage));
assert.equal(blobs.size, 0);
assert.equal(app.safeImagePath(oldImage), "");
const before = app.current();
node("#menuText").value = "Carbonara";
await app.submit();
assert.equal(previousSignal.aborted, true);
release(Response.json({ ok: true, image: photo }));
await flush();
assert.ok(!before.items[0].illustration);
assert.equal(app.current().items[0].matchedDishId, "carbonara");
for (const image of ['<svg onload="alert(1)"/>', photo + '"><x/>', Buffer.from("RIFF1234WEBP<svg/>").toString("base64")]) {
  generate = async () => Response.json({ ok: true, image, imageSource: "generated-gallery" });
  node("#menuText").value = "Fries";
  await app.submit();
  await flush();
  assert.equal(app.current().items[0].generation, "noImage");
  assert.equal(blobs.size, 0);
}
// A generation budget failure should leave the existing gallery available.
const probes = [];
generate = async ({ signature, cacheOnly }) => {
  probes.push([signature, cacheOnly]);
  if (signature === "Steak") return Response.json({}, { status: 429 });
  if (signature === "Lamb") return Response.json({}, { status: 404 });
  return Response.json({ ok: true, image: photo, imageOrigin: "ai-generated", imageSource: "generated-gallery" });
};
node("#menuText").value = "Steak\nLamb\nFries";
await app.submit();
await flush();
assert.deepEqual(probes, [["Steak", undefined], ["Lamb", true], ["Fries", true]]);
assert.equal(app.current().items[1].generation, "limited");
assert.equal(app.current().items[2].illustration.imageSource, "generated-gallery");
assert.equal(app.current().items[2].illustration.imageOrigin, "ai-generated");
console.log("Passed ordered resume, gallery priority, deduplication, live and reused AI marks, localization, budget fallback and scan cleanup.");
