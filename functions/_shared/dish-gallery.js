import { displayOnlyDishNames } from "../../data/internal/dish-aliases.js";
import {
  dishAliasResolutionPolicy, metadata, quarantinedDishAliases, quarantinedDishes,
} from "../../data/internal/index.js";
import { universalMenuItems } from "./universal-menu-items.js";

export function normalizeName(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[()[\]{}.,;:!?'"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildGallery() {
  const dishes = new Map(metadata.dishes.map(dish => [dish.id, dish]));
  const blocked = new Set([
    ...dishAliasResolutionPolicy.quarantinedAliases,
    ...universalMenuItems.flatMap(item => item.aliases),
  ].map(normalizeName));
  const index = new Map();
  function register(key, dish) {
    if (!key || !dish || blocked.has(key)) return;
    // A collision stays ambiguous even if a third spelling repeats one owner.
    index.set(key, index.has(key) && index.get(key) !== dish ? null : dish);
  }
  for (const { alias, dishId } of metadata.dishAliases) {
    register(normalizeName(alias), dishes.get(dishId));
  }

  // Display names only supplement the reviewed assignments. Never revive
  // rejected aliases or treat a choice between two names as a single dish.
  const reserved = new Set([
    ...index.keys(),
    ...displayOnlyDishNames.map(normalizeName),
    ...quarantinedDishAliases.map(entry => normalizeName(entry.alias)),
    ...quarantinedDishes.flatMap(dish => Object.values(dish.names || {}).map(normalizeName)),
  ]);
  for (const dish of metadata.dishes) {
    for (const name of Object.values(dish.names)) {
      const key = normalizeName(name);
      if (!reserved.has(key) && !key.includes("/")) register(key, dish);
    }
  }
  return index;
}

const gallery = buildGallery();

// All recognized names must agree. Only use the paired public assets on the
// verified record, never a path guessed from the menu or a model response.
export function findGalleryDish(names) {
  if (!Array.isArray(names)) return null;
  let match = null;
  for (const name of names) {
    if (typeof name !== "string") continue;
    const key = normalizeName(name);
    const dish = gallery.get(key);
    if (dish === undefined) continue;
    if (!dish || (match && match.dish !== dish)) return null;
    if (dish.imageCode !== dish.metadataCode ||
        !/^\/assets\/dishes\/main\/\d{6}-[a-z0-9_-]+\.webp$/i.test(dish.imagePath) ||
        !dish.imagePath.startsWith(`/assets/dishes/main/${dish.metadataCode}-`) ||
        dish.thumbPath !== dish.imagePath.replace("/main/", "/thumb/")) return null;
    match ||= { dish, matchedCandidate: name, normalizedName: key };
  }
  return match;
}

export function findGalleryImage(names) {
  const dish = findGalleryDish(names)?.dish;
  return dish ? { imagePath: dish.imagePath, thumbPath: dish.thumbPath } : null;
}
