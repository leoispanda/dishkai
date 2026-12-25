import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";

const script = await fs.readFile(new URL("../script.js", import.meta.url), "utf8");
const html = await fs.readFile(new URL("../index.html", import.meta.url), "utf8");
const publicScript = await fs.readFile(new URL("../public/script.js", import.meta.url), "utf8");
const publicHtml = await fs.readFile(new URL("../public/index.html", import.meta.url), "utf8");
assert.equal(publicScript, script, "The deployed script must match the root copy.");
assert.equal(publicHtml, html, "The deployed HTML must match the root copy.");
const bindingsStart = script.indexOf('\ndocument.querySelectorAll("[data-ui-lang]")');
assert.ok(bindingsStart > 0);

// Exercise the actual frontend functions without unrelated page event bindings.
const storage = new Map();
const elements = new Map();
function element(selector, properties = {}) {
  const node = {
    value: "", checked: false, innerHTML: "", textContent: "",
    querySelectorAll: () => [], setAttribute() {}, scrollIntoView() {},
    ...properties,
  };
  elements.set(selector, node);
  return node;
}
const grid = element("#visualMenuGrid");
const summary = element("#menuSummary");
element("#menuText", { value: "Pad Thai" });
element("#targetLanguage", { value: "en" });
element("#statusMessage");
element("#visual-menu");
const transparencyPage = element("#aiTransparencyPage", { hidden: true });

const appShell = element("#appShell", { hidden: false });

const contribution = element("#contributeUnknownDishes");
element("#menuImage", { files: [{ type: "image/png", size: 1024, name: "synthetic-menu.png" }] });

const now = 1_900_000_000_000;
class TestDate extends Date {
  static now() { return now; }
}
const requests = [];
const context = vm.createContext({
  console: { warn() {} },
  Date: TestDate, AbortController,
  FormData: class {
    values = [];
    append(...entry) { this.values.push(entry); }
  },
  localStorage: {
    getItem: (key) => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  },
  window: { setTimeout, clearTimeout, location: { pathname: "/ai-transparency", hash: "#data" } },
  document: {
    querySelector: (selector) => elements.get(selector),
    body: { classList: { toggle() {}, remove() {} } },
  },
  createImageBitmap: async () => { throw new Error("Image decoding is unavailable in this offline fixture."); },
  fetch: async (url, options) => {
    requests.push({ url, options });
    return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, items: [] }) };
  },
});
vm.runInContext(script.slice(0, bindingsStart), context);
vm.runInContext(`
  globalThis.frontend = {
    translations, renderVisualMenu, renderKnowledgeCardMarkup,
    renderSummary, isAiGeneratedImage,
    analyzeText, analyzeImage, isTransparencyPage, renderPageRoute,
    setLanguage: (language) => { uiLang = language; },
  };
  renderAnalysis = () => {};
  incrementUsageCount = () => {};
`, context);
const app = context.frontend;

for (const match of html.matchAll(/data-i18n="([^"]+)"/g)) {
  for (const language of ["en", "zh", "nl"]) {
    assert.ok(app.translations[language][match[1]], `${match[1]} must exist in ${language}.`);
  }
}
assert.ok(html.includes('id="data"'), "The data notice must have a direct anchor.");
assert.ok(html.includes('href="/ai-transparency#data"'));
assert.equal(app.isTransparencyPage(), true);
app.renderPageRoute();
assert.equal(transparencyPage.hidden, false);
assert.equal(appShell.hidden, true);
context.window.location.pathname = "/";
app.renderPageRoute();
assert.equal(appShell.hidden, false);
assert.equal(transparencyPage.hidden, true);
assert.ok(!/<input[^>]*id="contributeUnknownDishes"[^>]*\bchecked\b/.test(html), "Contributions must not be preselected.");
assert.ok(!/aiLabelHumanReviewed|estimatedNutrition/.test(script), "Unused review and nutrition claims must not remain in the UI glossary.");

const disclosureChecks = {
  en: {
    label: /AI-generated guide.*Unverified/,
    scan: /save AI-generated dish guides and illustrations.*everyone/,
    retention: [/English, Chinese and Dutch/, /no automatic expiry/, /excludes full menus and uploaded photos/, /independently of optional dish-name contributions/],
    reuse: /reused AI guides remain unverified/,
  },
  zh: {
    label: /AI 生成介绍.*未验证/,
    scan: /AI 生成的菜品介绍和示意图.*保存.*所有用户/,
    retention: [/中、英、荷三语/, /不设自动过期时间/, /不保存完整菜单和上传的照片/, /无论是否自愿贡献菜名/],
    reuse: /复用的 AI 介绍均未经验证/,
  },
  nl: {
    label: /AI-gegenereerde uitleg.*Niet geverifieerd/,
    scan: /bewaren door AI gemaakte uitleg en illustraties.*iedereen/,
    retention: [/Nederlands, Chinees en Engels/, /zonder automatische vervaldatum/, /geen volledige menu’s of geüploade foto’s/, /los van vrijwillige bijdragen/],
    reuse: /hergebruikte AI-uitleg blijft ongeverifieerd/,
  },
};
for (const [language, checks] of Object.entries(disclosureChecks)) {
  const words = app.translations[language];
  assert.match(words.aiGenerated, checks.label);
  assert.match(words.uploadProcessingNotice, checks.scan);
  assert.match(words.aiTransparencyContentMix, checks.reuse);
  for (const fact of checks.retention) assert.match(words.aiDataRetention, fact);
  assert.doesNotMatch(words.aiDataRetention, /90/);
  assert.match(words.aiDataContribution, /90/);
}
for (const key of ["uploadProcessingNotice", "aiTransparencyIntro", "aiTransparencyContentMix", "aiDataRetention",
  "aiDataContribution", "aiLabelGeneratedDescription", "aiLabelPreparedDescription"]) {
  assert.ok(html.includes(`data-i18n="${key}">${app.translations.en[key]}<`), `English fallback mismatch for ${key}`);
}

const matched = {
  orderIndex: 1, originalName: "Pad Thai", matchStatus: "matched",
  card: {
    metadataSource: "dishkai-database", imageOrigin: "ai-generated",
    imagePath: "/assets/dishes/thai/pad-thai.webp",
    thumbPath: "/assets/dishes/thai/pad-thai-thumb.webp", watchOuts: [],
  },
};
for (const language of ["en", "zh", "nl"]) {
  app.setLanguage(language);
  app.renderVisualMenu([matched]);
  assert.ok(grid.innerHTML.includes("thumbnail-provenance-label"));
  assert.ok(grid.innerHTML.includes(app.translations[language].aiGeneratedImageLabel));
  assert.ok(grid.innerHTML.includes('role="img"'), "The compact AI badge needs an accessible name.");
  assert.ok(!grid.innerHTML.includes('menu-card-thumb" aria-hidden'), "The badge must not be hidden from assistive technology.");
  const card = app.renderKnowledgeCardMarkup(matched);
  assert.ok(card.includes(app.translations[language].preparedContentLabel));
  assert.ok(!card.includes(app.translations[language].aiGenerated));
  assert.ok(!grid.innerHTML.includes(app.translations[language].aiGenerated));
  assert.ok(card.includes(app.translations[language].compositionEstimateNote));
  assert.ok(card.includes(app.translations[language].allergensNotConfirmed));
  assert.ok(card.includes(app.translations[language].safetyNote));
  assert.ok(card.includes(app.translations[language].aiImageLabel));
  for (const key of ["uploadProcessingNotice", "aiDataProcessing"]) {
    const text = app.translations[language][key];
    assert.ok(text.includes("OpenAI") && text.includes("MapKAI"));
    assert.doesNotMatch(text, /Gemini|Workers AI/);
  }
  app.renderSummary({ items: [matched], extractionSource: "openai-vision" });
  assert.ok(summary.innerHTML.includes("OpenAI"));
  app.renderSummary({ items: [matched], extractionSource: "local-fallback" });
  assert.ok(summary.innerHTML.includes(app.translations[language].localMenuReading));
}

app.setLanguage("en");
app.renderSummary({ items: [matched], extractionSource: "openai" });
assert.ok(summary.innerHTML.includes("OpenAI"), "Text reading provenance must reflect the actual provider.");
assert.doesNotMatch(html + script, /Gemini|Workers AI|DISHKAI_MENU_BRIDGE_SECRET|openai_free_credit_key/);
const absent = {
  orderIndex: 2, originalName: "Mystery", matchStatus: "unmatched",
  card: { metadataSource: "unmatched", imageOrigin: "none", aiImageLabel: "AI-generated preview" },
};
app.renderVisualMenu([absent]);
assert.ok(!grid.innerHTML.includes("thumbnail-provenance-label"));
const absentCard = app.renderKnowledgeCardMarkup(absent);
assert.ok(!absentCard.includes("AI-generated preview"), "A missing image must not be called an AI preview.");
assert.ok(!absentCard.includes("image-provenance-label"));
assert.ok(!absentCard.includes("knowledge-image"));
const photograph = {
  ...matched, card: { ...matched.card, imageOrigin: "restaurant-photo" },
};
app.renderVisualMenu([photograph]);
assert.ok(!grid.innerHTML.includes("thumbnail-provenance-label"), "An explicitly non-AI image must not get an AI badge.");
assert.ok(!app.renderKnowledgeCardMarkup(photograph).includes("image-provenance-label"));
assert.equal(app.isAiGeneratedImage(matched.card, "/assets/dishes/placeholders/unknown.webp"), false);

await app.analyzeText();
assert.equal(JSON.parse(requests.at(-1).options.body).contributeUnknownDishes, false, "Text analysis must work without a contribution.");
contribution.checked = true;
await app.analyzeText();
assert.equal(JSON.parse(requests.at(-1).options.body).contributeUnknownDishes, true);
await app.analyzeImage();
assert.equal(requests.at(-1).options.body.values.find(([key]) => key === "contributeUnknownDishes")[1], "true");
contribution.checked = false;
await app.analyzeImage();
assert.equal(requests.at(-1).options.body.values.find(([key]) => key === "contributeUnknownDishes")[1], "false");

console.log("AI transparency frontend checks passed: three-language notices, truthful menu image and source labels, optional contributions, and synchronized copies.");
