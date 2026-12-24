import assert from "node:assert/strict";
import { metadata } from "../data/internal/index.js";
import { analyzeMenuText, deriveIconTagIds, iconTags } from "../functions/_shared/menu-analysis.js";
import { menuTerm, dutchVerdicts } from "../functions/_shared/menu-terms.js";

const textures = new Set();
const glossary = new Set();
for (const dish of metadata.dishes) {
  for (const value of dish.textureProfile || []) textures.add(value);
  for (const value of [...dish.tasteProfile.basic, ...dish.distinctiveFlavorSources, ...dish.dietaryFlags,
    ...deriveIconTagIds(dish).filter(id => !iconTags[id])]) glossary.add(value);
  assert.notEqual(dutchVerdicts[dish.id] || dish.orderVerdict.nl, dish.orderVerdict.en, dish.id);
}
for (const value of [...textures, ...glossary]) {
  assert.match(menuTerm(value, "zh"), /[一-龥]/u, value);
  assert.match(menuTerm(value, "nl"), /[a-z]/i, value);
  assert.doesNotMatch(menuTerm(value, "nl"), /[一-龥]/u, value);
}
const menuText = "Pad Thai\nCarbonara\nTiramisu";
const results = {};
for (const targetLanguage of ["zh", "en", "nl"]) {
  const { items } = await analyzeMenuText({ menuText, targetLanguage, env: {} });
  assert.deepEqual(items.map(item => item.originalName), menuText.split("\n"));
  results[targetLanguage] = items;
}
assert.deepEqual(results.zh[1].card.texture, ["酱汁丝滑", "意面筋道", "腌猪肉有嚼劲"]);
assert.deepEqual(results.nl[0].card.texture, ["zachte noedels", "knapperige pinda’s", "knapperige taugé"]);
assert.ok(results.en[1].card.texture.includes("firm pasta"));
for (const items of Object.values(results)) {
  items.forEach((item, index) => {
    for (const [lang, delta] of Object.entries(item.translations)) {
      assert.deepEqual({ ...item.card, ...delta }, results[lang][index].card);
    }
  });
}
console.log("Passed", metadata.dishes.length, "dishes,", textures.size, "textures and", glossary.size, "other labels.");
