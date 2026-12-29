import assert from "node:assert/strict";
import { metadata } from "../data/internal/index.js";
import { findGalleryImage } from "../functions/_shared/dish-gallery.js";
import { analyzeMenuText, normalizeName } from "../functions/_shared/menu-analysis.js";

const numberedLines = ["7UP", "12 oz Steak", "3.5% Milk", "1. Nasi goreng", "2) 提拉米苏", "• 7UP"];
const numbered = await analyzeMenuText({ menuText: numberedLines.join("\n"), env: {} });
assert.deepEqual(numbered.items.map(item => item.originalName), numberedLines);
assert.deepEqual(numbered.items.map(item => item.cleanName), [
  "7UP", "12 oz Steak", "3.5% Milk", "Nasi goreng", "提拉米苏", "7UP",
]);
assert.equal(numbered.items[3].matchedDishId, "nasi-goreng");
assert.equal(numbered.items[4].matchedDishId, "tiramisu");

const cases = [
  ["nasi goreng", "nasi-goreng"],
  ["Hainanese Chicken Rice", "hainanese-chicken-rice"],
  ["pannenkoeken", "pannenkoeken"],
  ["appeltaart", "appeltaart"],
  ["acai bowl", "acai-bowl"],
  ["Uitsmijter Ham Kaas", "uitsmijter-ham-kaas"],
  ["mixed grill", "mixed-grill"],
  ["云吞面", "wonton-noodles"],
  ["越南烤肉米粉", "bun-thit-nuong"],
  ["土耳其红扁豆汤", "mercimek-corbasi"],
  ["炸香蕉", "pisang-goreng"],
  ["Homemade chocolate croissant", "pain-au-chocolat"],
  ["Traditional garnaalkroketten", "shrimp-croquettes"],
  ["Classic Broodje Kroket", "broodje-kroket"],
  ["提拉米苏", "tiramisu"],
  ["卡邦尼意面", "carbonara"],
  ["Misosoep", "miso-soup"],
  ["Baskische cheesecake", "tarta-de-queso-vasca"],
  ["Naan met tandoori-kip", "tandoori-chicken-naan"],
  ["Jägerschnitzel", "jaegerschnitzel"],
  ["House Misosoep salad", null],
  ["Kaassoufflé", null],
  ["frieten", null],
  ["roti", null],
  ["血肠", null],
  ["葡萄叶米卷", null],
  ["酿辣椒", null],
];

const result = await analyzeMenuText({
  menuText: cases.map(([menuName]) => menuName).join("\n"),
  sourceLanguage: "auto",
  targetLanguage: "en",
  env: {},
});

const failures = cases.flatMap(([menuName, expectedDishId], index) => {
  const item = result.items[index];
  if (!item) return [`${menuName}: missing result row`];
  if (expectedDishId === null && item.matchedDishId) {
    return [`${menuName}: expected no verified dish, got ${item.matchedDishId}`];
  }
  if (expectedDishId !== null && item.matchedDishId !== expectedDishId) {
    return [`${menuName}: expected ${expectedDishId}, got ${item.matchedDishId || item.matchStatus}`];
  }
  return [];
});

const tiramisu = result.items.find(item => item.originalName === "提拉米苏").card;
assert.deepEqual(findGalleryImage(["Tiramisù", "提拉米苏", "TIRAMISU"]), {
  imagePath: tiramisu.imagePath, thumbPath: tiramisu.thumbPath,
});
assert.equal(findGalleryImage(["Tiramisù", "Carbonara"]), null, "Competing translations cannot select a picture");
for (const name of ["Fries", "frieten", "酿辣椒", "葡萄叶米卷", "kaassoufflé", "fish curry", "roti", "special Misosoep"]) {
  assert.equal(findGalleryImage([name]), null, name);
}
const reviewed = new Set(metadata.dishAliases.map(entry => normalizeName(entry.alias)));
const supplemental = new Set();
for (const dish of metadata.dishes) {
  for (const name of Object.values(dish.names)) {
    const key = normalizeName(name);
    if (reviewed.has(key)) continue;
    const image = findGalleryImage([name]);
    if (!image) continue;
    assert.deepEqual(image, { imagePath: dish.imagePath, thumbPath: dish.thumbPath }, name);
    supplemental.add(key);
  }
}

console.log(JSON.stringify({
  casesChecked: cases.length,
  exactGalleryNamesAdded: supplemental.size,
  failures: failures.length,
}, null, 2));

if (failures.length) {
  console.error("\nMenu matching regressions:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}
