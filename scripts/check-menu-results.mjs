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
let paused = true;
let generate;
const context = vm.createContext({
  AbortController, Blob, atob, URL: {
    createObjectURL: blob => URL.createObjectURL(blob),
    revokeObjectURL(src) { revoked.push(src); URL.revokeObjectURL(src); },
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
    safeImagePath,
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
  return Response.json({ ok: true, image: photo });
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
for (const lang of ["zh", "nl", "en"]) {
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
assert.equal(app.safeImagePath(oldImage), "");
const before = app.current();
node("#menuText").value = "Carbonara";
await app.submit();
assert.equal(previousSignal.aborted, true);
release(Response.json({ ok: true, image: photo }));
await flush();
assert.ok(!before.items[0].illustration);
assert.equal(app.current().items[0].matchedDishId, "carbonara");
console.log("Passed long paste, ordered resume, gallery-first generation, priority, deduplication, localization and scan cleanup.");
