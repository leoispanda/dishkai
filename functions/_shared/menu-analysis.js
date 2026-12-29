import { bindGalleryName } from "./generated-gallery.js";
import { issueTicket } from "./dish-ticket.js";
import { containsObviousPersonalData } from "./unmatched-dishes.js";
import { menuTerm, dutchVerdicts } from "./menu-terms.js";
import { metadata } from "../../data/internal/index.js";
import { universalMenuItems } from "./universal-menu-items.js";
import { findGalleryDish, normalizeName } from "./dish-gallery.js";
import { aiError, menuAiConfigured, MENU_MODEL, requestOpenAiJson } from "./openai-client.js";

const MENU_BATCH_LINES = 48;
const MENU_BATCH_CHARACTERS = 8_000;
const MENU_BATCH_CALLS_PER_PHASE = 8;
const MENU_PHASE_MS = 60_000;
export const MAX_MENU_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_MENU_IMAGE_REQUEST_BYTES = MAX_MENU_IMAGE_BYTES + 32 * 1024;
const AI_FALLBACK_BATCH_ITEMS = 8;
const MENU_IMAGE_OUTPUT_TOKENS = 12_000;
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const CHEF_SPECIAL_IMAGE_PATH = "/assets/dishes/fallback/chef-special-pasta.webp";
const CHEF_SPECIAL_THUMB_PATH = "/assets/dishes/fallback/chef-special-pasta-thumb.webp";
const MENU_EXTRACTION_RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "dishkai_menu_extraction",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        menuText: {
          type: "string",
          enum: [""],
          description: "Leave empty. The server reconstructs the transcript from originalName.",
        },
        items: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              originalName: { type: "string" },
              cleanName: { type: "string" },
              canonicalCandidate: {
                type: "string",
                description: "Best short real dish name to match against DishKAI metadata, without toppings or sauces.",
              },
              matchCandidates: {
                type: "array",
                items: { type: "string" },
                description: "Short dish-name candidates from most specific to broadest, excluding pure ingredient lists.",
              },
              detectedLanguage: { type: "string" },
              possibleCategory: { type: "string" },
            },
            required: [
              "originalName",
              "cleanName",
              "canonicalCandidate",
              "matchCandidates",
              "detectedLanguage",
              "possibleCategory",
            ],
          },
        },
      },
      required: ["menuText", "items"],
    },
  },
};
const AI_FALLBACK_RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "dishkai_ai_fallback_cards",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cards: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              orderIndex: { type: "integer" },
              familiarName: { type: "string" },
              cuisineName: { type: "string" },
              orderVerdict: { type: "string" },
              shortDescription: { type: "string" },
              cooking: {
                type: "object",
                additionalProperties: false,
                properties: {
                  methods: { type: "array", items: { type: "string" } },
                  profile: { type: "string" },
                },
                required: ["methods", "profile"],
              },
              composition: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    name: { type: "string" },
                    estimatedPercent: { type: "integer" },
                    role: { type: "string" },
                    optional: { type: "boolean" },
                  },
                  required: ["name", "estimatedPercent", "role", "optional"],
                },
              },
              basicTaste: { type: "array", items: { type: "string" } },
              distinctiveFlavorSources: { type: "array", items: { type: "string" } },
              texture: { type: "array", items: { type: "string" } },
              watchOuts: { type: "array", items: { type: "string" } },
              visualDisclaimer: { type: "string" },
            },
            required: [
              "orderIndex", "familiarName", "cuisineName", "orderVerdict", "shortDescription",
              "cooking", "composition", "basicTaste", "distinctiveFlavorSources", "texture",
              "watchOuts", "visualDisclaimer",
            ],
          },
        },
      },
      required: ["cards"],
    },
  },
};

export const iconTags = {
  "signature-dish": { icon: "⭐", en: "Signature", zh: "代表菜", nl: "Signatuur" },
  "classic-dish": { icon: "🏛️", en: "Classic", zh: "经典", nl: "Klassieker" },
  "street-food": { icon: "🛵", en: "Street food", zh: "街头小吃", nl: "Streetfood" },
  "regional-dish": { icon: "📍", en: "Regional", zh: "地区特色", nl: "Regionaal" },
  "first-timer-friendly": { icon: "✅", en: "First-timer friendly", zh: "新手友好", nl: "Geschikt voor beginners" },
  "internationally-known": { icon: "🌍", en: "Well-known", zh: "知名度高", nl: "Bekend" },
  "safe-choice": { icon: "○", en: "Familiar flavors", zh: "熟悉口味", nl: "Vertrouwde smaken" },
  "chef-special": { icon: "★", en: "Chef special", zh: "主厨特别", nl: "Chefsspecial" },
  "ask-staff": { icon: "?", en: "Ask the staff", zh: "询问服务员", nl: "Vraag personeel" },
  noodle: { icon: "🍜", en: "Noodles", zh: "面/粉", nl: "Noedels" },
  pasta: { icon: "🍝", en: "Pasta", zh: "意面", nl: "Pasta" },
  pizza: { icon: "🍕", en: "Pizza", zh: "披萨", nl: "Pizza" },
  rice: { icon: "🍚", en: "Rice", zh: "米饭", nl: "Rijst" },
  soup: { icon: "🥣", en: "Soup", zh: "汤", nl: "Soep" },
  curry: { icon: "🥘", en: "Curry", zh: "咖喱", nl: "Curry" },
  dessert: { icon: "🍮", en: "Dessert", zh: "甜点", nl: "Dessert" },
  salad: { icon: "🥗", en: "Salad", zh: "沙拉", nl: "Salade" },
  starter: { icon: "🍅", en: "Starter", zh: "前菜", nl: "Voorgerecht" },
  bread: { icon: "🥖", en: "Bread", zh: "面包", nl: "Brood" },
  meat: { icon: "🍖", en: "Meat", zh: "肉类", nl: "Vlees" },
  main: { icon: "🍽️", en: "Main", zh: "主菜", nl: "Hoofdgerecht" },
  seafood: { icon: "🦪", en: "Seafood", zh: "海鲜", nl: "Zeevruchten" },
  dumpling: { icon: "🥟", en: "Dumpling", zh: "点心/饺子", nl: "Dumpling" },
  "fried-snack": { icon: "🍤", en: "Fried snack", zh: "炸物小吃", nl: "Gefrituurde snack" },
  "vegetable-main": { icon: "🥬", en: "Vegetable main", zh: "蔬菜主菜", nl: "Groentehoofdgerecht" },
  "raw-seafood": { icon: "🐟", en: "Raw seafood", zh: "生食海鲜", nl: "Rauwe zeevruchten" },
  "contains-peanut": { icon: "🥜", en: "Peanut", zh: "花生", nl: "Pinda" },
  "contains-egg": { icon: "🥚", en: "Egg", zh: "鸡蛋", nl: "Ei" },
  "contains-shellfish": { icon: "🦐", en: "Shellfish", zh: "甲壳类", nl: "Schaaldieren" },
  "contains-dairy": { icon: "🥛", en: "Dairy", zh: "乳制品", nl: "Zuivel" },
  "contains-gluten": { icon: "🌾", en: "Gluten", zh: "麸质", nl: "Gluten" },
  "contains-soy": { icon: "🫘", en: "Soy", zh: "大豆", nl: "Soja" },
  "contains-fish": { icon: "🐟", en: "Fish", zh: "鱼类", nl: "Vis" },
  "contains-sesame": { icon: "⚪", en: "Sesame", zh: "芝麻", nl: "Sesam" },
  "contains-pork": { icon: "🥓", en: "Pork", zh: "猪肉", nl: "Varkensvlees" },
  "contains-raw-fish": { icon: "🐟", en: "Raw fish", zh: "生鱼", nl: "Rauwe vis" },
  "contains-tree-nut": { icon: "◦", en: "Tree nut", zh: "坚果", nl: "Noten" },
  spicy: { icon: "🌶️", en: "Spicy", zh: "辣", nl: "Pittig" },
  tangy: { icon: "🍋", en: "Tangy", zh: "酸香", nl: "Friszuur" },
  sweet: { icon: "🍯", en: "Sweet", zh: "甜", nl: "Zoet" },
  creamy: { icon: "🧈", en: "Creamy", zh: "奶香厚重", nl: "Romig" },
};

function cleanText(value) {
  return String(value || "").trim();
}

export { normalizeName };

function localize(value, language = "en") {
  if (!value || typeof value !== "object") return value || "";
  return value[language] || value.en || value.zh || value.nl || "";
}

function byId(items) {
  return new Map(items.map((item) => [item.id, item]));
}

const ingredientById = byId(metadata.ingredients);
const seasoningById = byId(metadata.seasonings);
const cuisineById = byId(metadata.cuisines);
const cookingMethodById = byId(metadata.cookingMethods);
const riskById = byId(metadata.riskFlags);
const dishById = byId(metadata.dishes);

const aliasIndex = metadata.dishAliases.map((alias) => ({
  ...alias,
  normalizedAlias: normalizeName(alias.alias),
}));
const exactAliasIndex = new Map(aliasIndex.map(alias => [alias.normalizedAlias, alias]));
const partialAliasIndex = aliasIndex
  .filter((alias) => alias.normalizedAlias.length >= 6)
  .sort((left, right) => (
    right.normalizedAlias.length - left.normalizedAlias.length
    || Number(right.confidence || 0) - Number(left.confidence || 0)
  ));
const universalAliasIndex = universalMenuItems.flatMap((item) =>
  item.aliases.map((alias) => ({
    item,
    normalizedAlias: normalizeName(alias),
  })),
);

function splitMenuText(menuText) {
  return String(menuText || "")
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => ({
      orderIndex: index + 1,
      originalName: line,
      // Only strip a bullet or explicit list number, never a brand or serving size.
      cleanName: line.replace(/^(?:[-*•]|\d+[.)、])\s+/u, "").trim(),
      canonicalCandidate: "",
      matchCandidates: [],
      detectedLanguage: "unknown",
      possibleCategory: "",
      notes: "",
    }));
}

function buildExtractionPrompt(menuText, sourceLanguage, targetLanguage) {
  return `You are DishKAI's menu item extraction step.
Return valid JSON only. No markdown.
Preserve the original menu order. Do not invent dishes. Do not add house-special claims unless the text says so.
Extract likely dish names from this menu text.
This is for restaurant ordering, not recipes or encyclopedia content.
Rules:
- Output one item per orderable dish, drink, dessert, bread, brunch item, or side dish.
- Keep menu sections in the same visible order, but do not output section headers as dishes.
- Remove prices, currency symbols, calorie counts, item numbers, and decorative labels from cleanName.
- Keep useful dish modifiers in cleanName, such as "smoked salmon bagel", "ham and cheese omelette", or "spicy tuna roll".
- Add canonicalCandidate as the shortest real dish name a diner would recognize or a database should match, for example "Caprese", "Tuna tataki", "Caesar salad", "Goat cheese salad", or "Garlic scampi".
- Add distinct alternate matchCandidates from most specific to broadest. Do not repeat names already in the item.
- If a line contains a dish name plus a description, originalName should be the visible dish name or shortest dish line.
- Do not output sauce-choice or option-only lines as dishes, such as "Choice pesto mayonnaise or chili mayonnaise".
- For European café/brunch menus, include items like scrambled eggs, omelette, shakshuka, french toast, eggs benedict, avocado toast, granola bowl, tosti, broodje gezond, croissant, and pain au chocolat.
Leave menuText empty. Use the items array order and leave cleanName empty if identical to originalName.
Use this exact shape:
{
  "menuText": "",
  "items": [
    {
      "originalName": "Pad Thai €14",
      "cleanName": "Pad Thai",
      "canonicalCandidate": "Pad Thai",
      "matchCandidates": [],
      "detectedLanguage": "en",
      "possibleCategory": "noodle"
    }
  ]
}
sourceLanguage: ${sourceLanguage}
targetLanguage: ${targetLanguage}
menuText:
${menuText}`;
}

async function runRemoteMenuJson(prompt, env, { imageDataUrl, maxTokens, temperature = 0.1, responseFormat, deadline }) {
  const content = imageDataUrl
    ? [
      { type: "text", text: prompt },
      { type: "image_url", image_url: { url: imageDataUrl, detail: "original" } },
    ]
    : prompt;
  const response = await requestOpenAiJson({
    model: MENU_MODEL,
    messages: [
      { role: "system", content: "Return valid JSON only. Do not include markdown." },
      { role: "user", content },
    ],
    response_format: responseFormat,
    max_completion_tokens: maxTokens,
    temperature,
  }, env, deadline);
  return extractJsonObject(response, responseFormat === AI_FALLBACK_RESPONSE_FORMAT ? "cards" : "items");
}

function extractJsonObject(value, expectedField) {
  const choice = value?.choices?.[0];
  if (choice?.message?.refusal || choice?.finish_reason === "content_filter") {
    throw aiError("AI_RESPONSE_REFUSED", "The photo could not be read. Please upload a menu-only photo or paste menu text.", 422);
  }
  if (choice?.finish_reason === "length") {
    throw aiError("AI_OUTPUT_TRUNCATED", "This menu is too long to read in one scan. Please crop it into smaller sections or paste menu text.");
  }
  try {
    const parsed = JSON.parse(choice?.message?.content);
    if (Array.isArray(parsed?.[expectedField])) return parsed;
  } catch {
    // Drop the raw parser error because it may contain submitted menu text.
  }
  throw aiError("AI_INVALID_RESPONSE", "Menu reading returned an incomplete response. Please try again or paste menu text.");
}

function cleanExtractedItems(value, fallbackItems) {
  const rawItems = Array.isArray(value?.items) && value.items.length ? value.items : fallbackItems;
  return rawItems
    .map((item, index) => {
      const originalName = cleanText(item.originalName || item.cleanName || fallbackItems[index]?.originalName);
      const cleanName = cleanText(item.cleanName || item.originalName || fallbackItems[index]?.cleanName);
      return {
        orderIndex: Number.isFinite(Number(item.orderIndex)) ? Number(item.orderIndex) : index + 1,
        originalName,
        cleanName,
        canonicalCandidate: cleanText(item.canonicalCandidate || ""),
        matchCandidates: cleanMatchCandidates(item.matchCandidates),
        detectedLanguage: cleanText(item.detectedLanguage || "unknown"),
        possibleCategory: cleanText(item.possibleCategory || ""),
        notes: cleanText(item.notes || ""),
      };
    })
    .filter((item) => item.originalName || item.cleanName)
    .filter((item) => !isOptionOnlyLine(item.cleanName || item.originalName))
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((item, index) => ({ ...item, orderIndex: index + 1 }));
}

function cleanMatchCandidates(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(cleanText).filter(Boolean))].slice(0, 8);
}

function isOptionOnlyLine(value) {
  const normalized = normalizeName(value);
  if (!normalized) return false;
  if (!/\b(choice|choose|keuze|kies)\b/.test(normalized)) return false;
  return /\b(or|of|oder|ofwel)\b/.test(normalized)
    && /\b(mayonnaise|mayo|sauce|dressing|dip|vinaigrette|aioli)\b/.test(normalized);
}

// Batch complete rows, never fragments of a dish. The deadline and call
// budget apply to one HTTP request, including any subdivisions after "length".
async function processMenuBatches(rows, { maxRows, lengthOf, request, useLocal }) {
  const deadline = Date.now() + MENU_PHASE_MS;
  let remaining = MENU_BATCH_CALLS_PER_PHASE;

  async function processBatch(batch) {
    if (!batch.length) return;
    if (!remaining || Date.now() >= deadline || lengthOf(batch[0]) > MENU_BATCH_CHARACTERS) {
      return useLocal?.(batch);
    }
    remaining--;
    try {
      await request(batch, deadline);
    } catch (error) {
      const code = error?.code || "AI_SERVICE_UNAVAILABLE";
      if (code === "AI_OUTPUT_TRUNCATED" && batch.length > 1) {
        const middle = Math.ceil(batch.length / 2);
        await processBatch(batch.slice(0, middle));
        await processBatch(batch.slice(middle));
        return;
      }
      console.warn("DishKAI menu batch unavailable", { code });
      // Refusals are specific to a batch. Transport, quota or auth errors
      // should stop further paid calls for this phase.
      if (code !== "AI_OUTPUT_TRUNCATED" && code !== "AI_RESPONSE_REFUSED") remaining = 0;
      useLocal?.(batch);
    }
  }

  let batch = [];
  let characters = 0;
  for (const row of rows) {
    const length = lengthOf(row);
    if (batch.length && (batch.length >= maxRows || characters + 1 + length > MENU_BATCH_CHARACTERS)) {
      await processBatch(batch);
      batch = [];
      characters = 0;
    }
    characters += length + (batch.length ? 1 : 0);
    batch.push(row);
  }
  await processBatch(batch);
}

async function extractItems(menuText, sourceLanguage, targetLanguage, env) {
  if (!menuAiConfigured(env)) {
    return { items: cleanExtractedItems(null, splitMenuText(menuText)), extractionSource: "local-fallback" };
  }
  const items = [];
  const localOrderIndices = new Set();
  function append(batchItems, local) {
    for (const item of batchItems) {
      const orderIndex = items.length + 1;
      if (local) localOrderIndices.add(orderIndex);
      items.push({ ...item, orderIndex });
    }
  }
  const lines = menuText.split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean);
  await processMenuBatches(lines, {
    maxRows: MENU_BATCH_LINES,
    lengthOf: line => line.length,
    useLocal: batch => append(cleanExtractedItems(null, splitMenuText(batch.join("\n"))), true),
    async request(batch, deadline) {
      const text = batch.join("\n");
      const parsed = await runRemoteMenuJson(
        buildExtractionPrompt(text, sourceLanguage, targetLanguage), env,
        {
          maxTokens: Math.min(12_000, 1600 + Math.max(batch.length * 160, text.length)),
          responseFormat: MENU_EXTRACTION_RESPONSE_FORMAT,
          deadline,
        },
      );
      // Never promote unprocessed input to an AI-extracted name.
      if (!parsed.items.length || parsed.items.some(item => !item?.originalName && !item?.cleanName)) {
        append(cleanExtractedItems(null, splitMenuText(text)), true);
        return;
      }
      append(cleanExtractedItems(parsed, []), false);
    },
  });
  if (localOrderIndices.size === items.length) return { items, extractionSource: "local-fallback" };
  return {
    items,
    extractionSource: localOrderIndices.size ? "openai-local" : "openai",
    model: MENU_MODEL,
    localOrderIndices,
  };
}

function buildImageExtractionPrompt(sourceLanguage, targetLanguage) {
  return `You are DishKAI's menu photo OCR and item extraction step.
Return valid JSON only. No markdown.
Read the visible menu text from the image and extract likely dish names.
Preserve the visible menu order. Do not invent dishes. Do not add house-special claims unless the image says so.
Ignore decorative text, addresses, phone numbers, opening hours, allergen legends, and prices unless needed to distinguish a dish.
This image may be a café, brunch, bistro, tapas, bakery, hotel breakfast, or European restaurant menu.
Rules:
- Leave menuText empty. Return each readable dish once in items in visible order, preserving repeated listings.
- Include orderable foods even when they are simple: scrambled eggs, omelette, shakshuka, french toast, eggs benedict, avocado toast, granola bowl, croissant, pain au chocolat, tosti, broodje gezond, quiche, cakes, salads, soups, sides, and desserts.
- Do not output section headers like "Breakfast", "Mains", "Desserts", "Drinks", or "Extras" as dishes.
- Remove prices, currency symbols, calories, and item numbers from cleanName. Leave it empty if identical to originalName.
- Keep useful modifiers in cleanName, such as protein, sauce, filling, or cooking style.
- Add canonicalCandidate as the shortest real dish name a diner would recognize or DishKAI should match.
- Add distinct alternative matchCandidates, excluding pure toppings and sauce-only choices. Use [] if none.
- If a dish line wraps across two visual lines, combine it into one item.
- Include readable dishes even when their meaning is uncertain.
- Do not output sauce-choice or option-only lines as dishes, such as "Choice pesto mayonnaise or chili mayonnaise".
Use this exact shape:
{
  "menuText": "",
  "items": [
    {
      "originalName": "visible dish name as written",
      "cleanName": "normalized dish name without price",
      "canonicalCandidate": "short real dish name for database matching",
      "matchCandidates": [],
      "detectedLanguage": "en",
      "possibleCategory": "noodle"
    }
  ]
}
sourceLanguage: ${sourceLanguage}
targetLanguage: ${targetLanguage}`;
}

async function extractItemsFromImage(image, sourceLanguage, targetLanguage, env) {
  if (!menuAiConfigured(env)) {
    return {
      ok: false,
      statusCode: 503,
      error: "IMAGE_AI_NOT_CONFIGURED",
      message: "Menu photo reading is not configured on the backend. Please paste menu text instead.",
    };
  }

  const imageDataUrl = await imageToDataUrl(image);
  const parsed = await runRemoteMenuJson(
    buildImageExtractionPrompt(sourceLanguage, targetLanguage),
    env,
    { imageDataUrl, maxTokens: MENU_IMAGE_OUTPUT_TOKENS, responseFormat: MENU_EXTRACTION_RESPONSE_FORMAT },
  );
  const fallbackItems = splitMenuText(parsed.menuText || "");
  const items = cleanExtractedItems(parsed, fallbackItems);
  return {
    ok: true,
    items,
    menuText: String(parsed.menuText || items.map((item) => item.originalName).join("\n")).trim(),
    extractionSource: "openai-vision",
    model: MENU_MODEL,
  };
}

async function imageToDataUrl(image) {
  if (!image || typeof image.arrayBuffer !== "function") {
    const error = new Error("No image file was uploaded.");
    error.code = "IMAGE_REQUIRED";
    throw error;
  }

  const type = String(image.type || "image/jpeg").toLowerCase();
  if (!SUPPORTED_IMAGE_TYPES.has(type)) {
    const error = new Error("Unsupported image type. Please upload a JPEG, PNG, WebP, or GIF menu photo.");
    error.code = "UNSUPPORTED_IMAGE_TYPE";
    throw error;
  }

  const size = Number(image.size || 0);
  if (Number.isFinite(size) && size > MAX_MENU_IMAGE_BYTES) {
    const error = new Error("Image is too large. Please upload a smaller menu photo.");
    error.code = "IMAGE_TOO_LARGE";
    throw error;
  }

  const buffer = await image.arrayBuffer();
  if (buffer.byteLength > MAX_MENU_IMAGE_BYTES) {
    const error = new Error("Image is too large. Please upload a smaller menu photo.");
    error.code = "IMAGE_TOO_LARGE";
    throw error;
  }

  return `data:${type};base64,${base64EncodeBytes(new Uint8Array(buffer))}`;
}

function base64EncodeBytes(bytes) {
  if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function candidateDishNames(item) {
  const names = [
    item.cleanName,
    item.canonicalCandidate,
    ...(Array.isArray(item.matchCandidates) ? item.matchCandidates : []),
    item.originalName,
  ];

  const direct = new Set(names.map(name => String(name || "").trim()).filter(Boolean));
  const all = new Set(direct);
  for (const name of [item.cleanName, item.originalName]) {
    for (const guess of heuristicDishNameCandidates(name)) all.add(guess);
  }
  return { direct, candidates: [...all] };
}

function heuristicDishNameCandidates(value) {
  const text = cleanText(value);
  if (!text || isOptionOnlyLine(text)) return [];

  const candidates = [];
  const pipeBase = text.split("|")[0]?.trim();
  if (pipeBase && pipeBase !== text) candidates.push(pipeBase);

  const withBase = text.split(/\s+(?:with|met|served with|geserveerd met)\s+/i)[0]?.trim();
  if (withBase && withBase !== text) candidates.push(withBase);

  const normalized = normalizeName(pipeBase || withBase || text);
  if (normalized === "caprese") candidates.push("caprese salad");
  if (normalized === "carpaccio" || normalized === "beef carpaccio") candidates.push("beef carpaccio");
  if (normalized === "caesar salad") candidates.push("caesar salad");
  if (normalized === "tuna tataki") candidates.push("tuna tataki");
  if (normalized === "scampi") candidates.push("scampi", "garlic scampi");

  return candidates;
}

function findBestAliasMatch(item) {
  const { direct, candidates } = candidateDishNames(item);
  function exactMatch(names) {
    for (const candidate of names) {
      const normalizedName = normalizeName(candidate);
      const alias = exactAliasIndex.get(normalizedName);
      if (alias) {
        return { alias, normalizedName, confidence: alias.confidence || 1, matchedCandidate: candidate, candidateNames: candidates };
      }
    }
  }

  const exact = exactMatch(direct);
  if (exact) return exact;

  // Exact localized names can be more specific than an embedded alias.
  // Do not turn display names into substring or heuristic matches.
  const gallery = findGalleryDish([item.cleanName, item.originalName]);
  if (gallery) {
    return {
      alias: { dishId: gallery.dish.id },
      normalizedName: gallery.normalizedName,
      matchedCandidate: gallery.matchedCandidate,
      candidateNames: candidates,
      confidence: 0.98,
    };
  }

  const heuristic = exactMatch(candidates.slice(direct.size));
  if (heuristic) return heuristic;
  for (const candidate of candidates) {
    const normalizedName = normalizeName(candidate);
    const alias = partialAliasIndex.find(entry => normalizedName.includes(entry.normalizedAlias));
    if (alias) {
      return {
        alias, normalizedName, confidence: Math.min(alias.confidence || 0.82, 0.86),
        matchedCandidate: candidate, candidateNames: candidates,
      };
    }
  }
  return {
    alias: null,
    normalizedName: normalizeName(item.cleanName || item.originalName),
    confidence: 0,
    matchedCandidate: "",
    candidateNames: candidates,
  };
}

function findUniversalMenuItem(item) {
  const { candidates } = candidateDishNames(item);
  for (const candidate of candidates) {
    const normalizedName = normalizeName(candidate);
    if (!normalizedName) continue;
    const match = universalAliasIndex.find((entry) => entry.normalizedAlias === normalizedName);
    if (match) {
      return {
        item: match.item,
        normalizedName,
        matchedCandidate: candidate,
        candidateNames: candidates,
        confidence: match.item.confidence || 0.74,
      };
    }
  }

  return {
    item: null,
    normalizedName: normalizeName(item.cleanName || item.originalName),
    matchedCandidate: "",
    candidateNames: candidates,
    confidence: 0,
  };
}

function itemDisplayName(item, language) {
  return localize(item.names, language);
}

function componentDisplay(component, targetLanguage) {
  const source = component.itemType === "seasoning"
    ? seasoningById.get(component.itemId)
    : ingredientById.get(component.itemId);
  return {
    name: localize(source?.names, targetLanguage),
    estimatedPercent: component.estimatedPercent,
    role: component.role,
    optional: Boolean(component.optional),
  };
}

function flavorSourceDisplay(id, targetLanguage) {
  const source = seasoningById.get(id) || ingredientById.get(id);
  return localize(source?.names, targetLanguage) || menuTerm(id, targetLanguage);
}

const allergenRiskMap = {
  peanut: "contains-peanut",
  egg: "contains-egg",
  shellfish: "contains-shellfish",
  fish: "contains-fish",
  dairy: "contains-dairy",
  gluten: "contains-gluten",
  soy: "contains-soy",
  sesame: "contains-sesame",
  "tree-nut": "contains-tree-nut",
};

const porkIngredientIds = new Set([
  "pork", "bacon", "pork-cutlet", "sausage", "smoked-sausage", "minced-pork", "guanciale-or-pancetta",
  "mortadella",
]);
const glutenIngredientIds = new Set([
  "pasta", "spaghetti", "pasta-sheets", "pizza-dough", "wheat-flour", "bread", "ladyfingers",
  "potato-gnocchi", "ravioli-dough", "ramen-noodles", "tempura-batter", "dumpling-wrapper",
  "wheat-noodles", "egg-noodles", "pretzel-dough", "pastry-crust", "pancake-batter", "waffle-batter",
  "tortilla", "pita", "couscous", "brioche-bun", "naan-bread",
]);
const rawFishIngredientIds = new Set(["raw-fish", "raw-herring", "raw-white-fish"]);

function riskFlagsForDish(dish) {
  const riskIds = new Set(dish.riskFlags || []);
  (dish.composition || []).forEach((component) => {
    const source = component.itemType === "seasoning"
      ? seasoningById.get(component.itemId)
      : ingredientById.get(component.itemId);
    (source?.allergens || []).forEach((allergen) => {
      const riskId = allergenRiskMap[allergen];
      if (riskId) riskIds.add(riskId);
    });
    if (porkIngredientIds.has(component.itemId)) riskIds.add("contains-pork");
    if (glutenIngredientIds.has(component.itemId)) riskIds.add("contains-gluten");
    if (rawFishIngredientIds.has(component.itemId)) riskIds.add("contains-raw-fish");
  });
  return [...riskIds];
}

function riskDisplay(id, targetLanguage) {
  const risk = riskById.get(id);
  return localize(risk?.names, targetLanguage) || id;
}

function cookingMethodDisplay(id, targetLanguage) {
  const method = cookingMethodById.get(id);
  return localize(method?.names, targetLanguage) || id;
}

function tagLabel(tagId, targetLanguage) {
  const tag = iconTags[tagId];
  if (!tag) return { id: tagId, icon: "", label: menuTerm(tagId, targetLanguage) };
  return { id: tagId, icon: tag.icon, label: tag[targetLanguage] || tag.en };
}

function localizedVariations(dish, targetLanguage) {
  return (dish.commonVariations || []).map((variation) => ({
    label: localize(variation.label, targetLanguage),
    note: localize(variation.note, targetLanguage),
  })).filter((variation) => variation.label || variation.note);
}

function verifiedVisualNote(targetLanguage) {
  return localize({
    en: "Visual reference only. Actual dish may vary by restaurant.",
    zh: "图片仅供参考。实际出品会因餐厅而异。",
    nl: "Alleen visuele referentie. Het gerecht kan per restaurant verschillen.",
  }, targetLanguage);
}

export function deriveIconTagIds(dish) {
  const tagIds = [];
  const riskFlags = riskFlagsForDish(dish);
  if (dish.cuisineRole?.level === "signature") tagIds.push("signature-dish");
  if (dish.cuisineRole?.level === "classic") tagIds.push("classic-dish");
  if (dish.cuisineRole?.level === "regional") tagIds.push("regional-dish");
  if (dish.cuisineRole?.level === "street-food") tagIds.push("street-food");
  if (dish.cuisineRole?.tags?.includes("first-timer-friendly")) tagIds.push("first-timer-friendly");
  if (dish.cuisineRole?.tags?.includes("internationally-known")) tagIds.push("internationally-known");
  if (dish.goodForTags?.includes("safe-choice")) tagIds.push("safe-choice");
  if (dish.category) tagIds.push(dish.category);
  if (riskFlags.includes("contains-peanut")) tagIds.push("contains-peanut");
  if (riskFlags.includes("contains-egg")) tagIds.push("contains-egg");
  if (riskFlags.includes("contains-shellfish")) tagIds.push("contains-shellfish");
  if (riskFlags.includes("contains-gluten")) tagIds.push("contains-gluten");
  if (riskFlags.includes("contains-soy")) tagIds.push("contains-soy");
  if (riskFlags.includes("contains-fish")) tagIds.push("contains-fish");
  if (riskFlags.includes("contains-sesame")) tagIds.push("contains-sesame");
  if (riskFlags.includes("contains-pork")) tagIds.push("contains-pork");
  if (riskFlags.includes("contains-raw-fish")) tagIds.push("contains-raw-fish");
  if (riskFlags.includes("contains-tree-nut")) tagIds.push("contains-tree-nut");
  if (dish.tasteProfile?.basic?.some((taste) => String(taste).includes("spicy"))) tagIds.push("spicy");
  if (dish.tasteProfile?.basic?.some((taste) => ["sour", "tangy"].includes(taste))) tagIds.push("tangy");
  if (dish.tasteProfile?.basic?.includes("sweet")) tagIds.push("sweet");
  return [...new Set(tagIds)].slice(0, 7);
}

function cardTransparency(targetLanguage, contentOrigin, hasGeneratedImage = false) {
  return {
    contentOrigin,
    imageOrigin: hasGeneratedImage ? "ai-generated" : "none",
    restaurantConfirmed: false,
    allergenStatus: "not-restaurant-confirmed",
    compositionDisclaimer: localize({
      en: "Estimated composition. Ingredients and proportions may vary by restaurant.",
      zh: "估算配料比例。实际配料和比例可能因餐厅而异。",
      nl: "Geschatte samenstelling. Ingrediënten en verhoudingen kunnen per restaurant verschillen.",
    }, targetLanguage),
  };
}

function buildCard(dish, originalName, targetLanguage) {
  const cuisine = cuisineById.get(dish.cuisineId);
  const riskFlags = riskFlagsForDish(dish);
  return {
    ...cardTransparency(targetLanguage, "stored-knowledge", Boolean(dish.imagePath || dish.thumbPath)),
    originalName,
    familiarName: itemDisplayName(dish, targetLanguage),
    imagePath: dish.imagePath,
    thumbPath: dish.thumbPath,
    orderVerdict: targetLanguage === "nl" && dutchVerdicts[dish.id] || localize(dish.orderVerdict, targetLanguage),
    cuisineName: localize(cuisine?.names, targetLanguage),
    cuisineRole: {
      level: dish.cuisineRole?.level || "",
      note: localize(dish.cuisineRole?.description, targetLanguage),
    },
    cooking: {
      methods: (dish.cookingMethods || []).map((id) => cookingMethodDisplay(id, targetLanguage)),
      profile: localize(dish.cookingProfile, targetLanguage),
    },
    shortDescription: localize(dish.shortDescription, targetLanguage),
    composition: (dish.composition || [])
      .slice()
      .sort((a, b) => (a.displayPriority || 0) - (b.displayPriority || 0))
      .map((component) => componentDisplay(component, targetLanguage)),
    basicTaste: (dish.tasteProfile?.basic || []).map((text) => menuTerm(text, targetLanguage)),
    distinctiveFlavorSources: (dish.distinctiveFlavorSources || []).map((id) => flavorSourceDisplay(id, targetLanguage)),
    texture: (dish.textureProfile || []).map((text) => menuTerm(text, targetLanguage)),
    watchOuts: riskFlags.map((id) => riskDisplay(id, targetLanguage)),
    dietaryNotes: (dish.dietaryFlags || []).map((text) => menuTerm(text, targetLanguage)),
    commonVariations: localizedVariations(dish, targetLanguage),
    visualDisclaimer: localize(dish.visualDisclaimer, targetLanguage),
    aiImageLabel: verifiedVisualNote(targetLanguage),
    iconTags: deriveIconTagIds(dish).map((id) => tagLabel(id, targetLanguage)),
    metadataSource: "dishkai-database",
    verified: true,
  };
}

function universalMenuCard(universalItem, item, targetLanguage) {
  const copy = universalItem.copy[targetLanguage] || universalItem.copy.en;
  return {
    ...cardTransparency(targetLanguage, "stored-guidance"),
    originalName: item.originalName,
    familiarName: copy.familiarName,
    orderVerdict: copy.orderVerdict,
    cuisineName: localize({
      en: "Universal menu item",
      zh: "通用菜单项",
      nl: "Algemeen menu-item",
    }, targetLanguage),
    cuisineRole: {
      level: "universal",
      note: localize({
        en: "This is broad ordering guidance for common menu items, not a verified fixed dish recipe.",
        zh: "这是常见菜单项的通用点餐参考，不是某一道固定菜的已验证做法。",
        nl: "Dit is brede bestelrichtlijn voor veelvoorkomende menu-items, geen geverifieerd vast gerecht.",
      }, targetLanguage),
    },
    cooking: {
      methods: [],
      profile: copy.cookingProfile,
    },
    shortDescription: copy.shortDescription,
    composition: copy.composition.map(([name, estimatedPercent, role, optional]) => ({
      name,
      estimatedPercent,
      role,
      optional: Boolean(optional),
    })),
    basicTaste: copy.basicTaste,
    distinctiveFlavorSources: copy.distinctiveFlavorSources,
    texture: copy.texture,
    watchOuts: copy.watchOuts,
    visualDisclaimer: copy.visualDisclaimer,
    aiImageLabel: localize({
      en: "Universal guidance. Ask the restaurant for exact ingredients, allergens, and preparation.",
      zh: "通用参考。具体配料、过敏原和做法请向餐厅确认。",
      nl: "Algemene richtlijn. Vraag het restaurant naar exacte ingredienten, allergenen en bereiding.",
    }, targetLanguage),
    iconTags: (universalItem.iconTags || ["ask-staff"]).map((id) => tagLabel(id, targetLanguage)),
    metadataSource: "universal-generic",
    verified: false,
  };
}

function unmatchedCard(item, targetLanguage) {
  if (isChefSpecialItem(item)) return chefSpecialCard(item, targetLanguage);

  const message = {
    en: "This dish is not in the starter database yet.",
    zh: "这道菜暂时还不在 DishKAI 初始数据库中。",
    nl: "Dit gerecht staat nog niet in de startdatabase.",
  };
  return {
    ...cardTransparency(targetLanguage, "missing-metadata"),
    originalName: item.originalName,
    familiarName: item.cleanName,
    orderVerdict: message[targetLanguage] || message.en,
    shortDescription: message[targetLanguage] || message.en,
    iconTags: [],
    metadataSource: "unmatched",
    verified: false,
  };
}

function isChefSpecialItem(item) {
  const names = [
    item.originalName,
    item.cleanName,
    item.normalizedName,
    item.canonicalCandidate,
    ...(item.matchCandidates || []),
  ].map(normalizeName).filter(Boolean);
  // The only special in the gallery depicts pasta. "Daily special" alone
  // tells us nothing about the food on the plate.
  return names.some(name => /\b(?:pasta|spaghetti|linguine|penne|tagliatelle)\b|意面|意大利面/u.test(name))
    && names.some((name) => (
      name.includes("chef special")
      || name.includes("chefs special")
      || name.includes("chef s special")
      || name.includes("special pasta")
      || name.includes("pasta of the chef")
      || name.includes("pasta van de chef")
      || name.includes("pasta del chef")
      || name.includes("pasta dello chef")
      || name.includes("daily special")
      || name.includes("special of the day")
      || name.includes("主厨")
      || name.includes("厨师推荐")
    ));
}

function chefSpecialCard(item, targetLanguage) {
  const content = {
    en: {
      familiarName: "Chef Special Pasta",
      cuisineName: "Ask the staff",
      orderVerdict: "Potentially worth asking about. Confirm today's sauce, main ingredients, allergens, and portion before ordering.",
      shortDescription: "A restaurant-defined pasta special, often based on the chef's current sauce, seasonal ingredients, or daily recommendation rather than a fixed recipe.",
      cookingProfile: "Usually served in the restaurant's current chef style; the exact sauce and toppings vary by place and day.",
      composition: [
        "pasta base",
        "today's sauce",
        "chef's chosen topping",
        "cheese, herbs, or finish",
      ],
      basicTaste: ["ask staff", "restaurant-specific"],
      distinctiveFlavorSources: ["today's sauce", "seasonal ingredients", "chef's style"],
      texture: ["depends on sauce", "pasta bite varies"],
      watchOuts: ["Ask whether it contains dairy, gluten, seafood, nuts, pork, or alcohol."],
      visualDisclaimer: "Surprise reference only. Actual dish depends on the restaurant.",
      aiImageLabel: "Visual prompt to ask the staff. Not a verified DishKAI recipe or fixed dish photo.",
    },
    zh: {
      familiarName: "主厨特别意面",
      cuisineName: "请询问服务员",
      orderVerdict: "这通常是餐厅自定义菜，可能值得点；下单前建议确认今日酱汁、主要配料、过敏原和份量。",
      shortDescription: "这不是固定标准菜名，通常代表当天推荐、季节食材或主厨风格的意面。",
      cookingProfile: "通常按餐厅当天的主厨风格出餐，具体酱汁和配料会随店家变化。",
      composition: [
        "意面基底",
        "今日酱汁",
        "主厨选择的配料",
        "奶酪、香草或收尾",
      ],
      basicTaste: ["需要询问", "随餐厅而变"],
      distinctiveFlavorSources: ["今日酱汁", "季节食材", "主厨风格"],
      texture: ["取决于酱汁", "意面口感可能不同"],
      watchOuts: ["建议询问是否含乳制品、麸质、海鲜、坚果、猪肉或酒精。"],
      visualDisclaimer: "惊喜参考图。实际出品取决于餐厅。",
      aiImageLabel: "这是提醒顾客询问服务员的视觉参考，不是 DishKAI 已验证菜谱或固定实物图。",
    },
    nl: {
      familiarName: "Pasta van de chef",
      cuisineName: "Vraag het personeel",
      orderVerdict: "Mogelijk interessant om naar te vragen. Check voor het bestellen de saus van vandaag, hoofdingredienten, allergenen en portie.",
      shortDescription: "Een restaurantspecifieke pastaspecial, vaak gebaseerd op de saus van de chef, seizoensproducten of dagaanbeveling in plaats van een vast recept.",
      cookingProfile: "Meestal geserveerd in de actuele stijl van de chef; saus en toppings verschillen per restaurant en dag.",
      composition: [
        "pastabasis",
        "saus van vandaag",
        "topping gekozen door de chef",
        "kaas, kruiden of afwerking",
      ],
      basicTaste: ["vraag personeel", "restaurantspecifiek"],
      distinctiveFlavorSources: ["saus van vandaag", "seizoensproducten", "stijl van de chef"],
      texture: ["hangt af van de saus", "pastabite kan verschillen"],
      watchOuts: ["Vraag of het zuivel, gluten, zeevruchten, noten, varkensvlees of alcohol bevat."],
      visualDisclaimer: "Verrassingsreferentie. Het echte gerecht hangt af van het restaurant.",
      aiImageLabel: "Visuele hint om het personeel te vragen. Geen geverifieerd DishKAI-recept of vaste gerechtfoto.",
    },
  };
  const copy = content[targetLanguage] || content.en;
  return {
    ...cardTransparency(targetLanguage, "stored-guidance", true),
    originalName: item.originalName,
    familiarName: copy.familiarName,
    imagePath: CHEF_SPECIAL_IMAGE_PATH,
    thumbPath: CHEF_SPECIAL_THUMB_PATH,
    orderVerdict: copy.orderVerdict,
    cuisineName: copy.cuisineName,
    cooking: {
      methods: [],
      profile: copy.cookingProfile,
    },
    shortDescription: copy.shortDescription,
    composition: copy.composition.map((name, index) => ({
      name,
      estimatedPercent: [40, 30, 20, 10][index],
      role: "ask-staff",
      optional: index > 1,
    })),
    basicTaste: copy.basicTaste,
    distinctiveFlavorSources: copy.distinctiveFlavorSources,
    texture: copy.texture,
    watchOuts: copy.watchOuts,
    visualDisclaimer: copy.visualDisclaimer,
    aiImageLabel: copy.aiImageLabel,
    iconTags: ["chef-special", "ask-staff", "pasta"].map((id) => tagLabel(id, targetLanguage)),
    metadataSource: "unmatched",
    verified: false,
  };
}


function buildAiFallbackPrompt(items, targetLanguage) {
  const compactItems = items.map((item) => ({
    orderIndex: item.orderIndex,
    originalName: item.originalName,
    cleanName: item.cleanName,
    possibleCategory: item.possibleCategory,
  }));
  return `You are DishKAI's temporary dish estimate step.
Return valid JSON only. No markdown.
These dishes were not found in DishKAI's verified metadata.
Generate concise diner-facing estimates for ordering decisions.
Do not write recipes, cooking steps, exact measurements, or claim verification.
Preserve orderIndex exactly.
Write every display value in ${({ zh: "Simplified Chinese", nl: "Dutch", en: "English" })[targetLanguage] || "English"}, including every texture, taste, flavor, ingredient, cooking method, warning and disclaimer. Translate the example values too. Keep JSON keys unchanged.
Use this exact shape:
{
  "cards": [
    {
      "orderIndex": 1,
      "familiarName": "translated or familiar dish name",
      "cuisineName": "likely cuisine or broad region",
      "orderVerdict": "one short ordering recommendation",
      "shortDescription": "one short sentence explaining what it usually is",
      "cooking": {
        "methods": ["grilled"],
        "profile": "one short diner's-perspective preparation sentence"
      },
      "composition": [
        { "name": "main ingredient", "estimatedPercent": 45, "role": "base" }
      ],
      "basicTaste": ["savory", "mild"],
      "distinctiveFlavorSources": ["garlic", "soy sauce"],
      "texture": ["soft", "crisp"],
      "watchOuts": ["May contain gluten"],
      "visualDisclaimer": "AI-generated estimate. Actual dish may vary by restaurant."
    }
  ]
}
Items:
${JSON.stringify(compactItems)}`;
}

function cleanPercent(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.min(100, Math.round(number / 5) * 5));
}

function cardTextList(value) {
  return Array.isArray(value) ? value.map(cleanText).filter(Boolean) : [];
}

function cleanAiFallbackCard(rawCard, item, targetLanguage) {
  const fallbackMessage = {
    en: "AI-generated estimate. Not yet verified in DishKAI database.",
    zh: "AI 估算结果，尚未进入 DishKAI 已验证数据库。",
    nl: "AI-schatting. Nog niet geverifieerd in de DishKAI-database.",
  };
  const display = (text) => menuTerm(text, targetLanguage);
  const composition = Array.isArray(rawCard?.composition) ? rawCard.composition : [];
  return {
    ...cardTransparency(targetLanguage, "ai-generated"),
    originalName: item.originalName,
    familiarName: cleanText(rawCard?.familiarName || item.cleanName || item.originalName),
    cuisineName: cleanText(rawCard?.cuisineName || localize({ en: "AI estimate", zh: "AI 估算", nl: "AI-schatting" }, targetLanguage)),
    orderVerdict: cleanText(rawCard?.orderVerdict || fallbackMessage[targetLanguage] || fallbackMessage.en),
    shortDescription: cleanText(rawCard?.shortDescription || fallbackMessage[targetLanguage] || fallbackMessage.en),
    cooking: {
      methods: cardTextList(rawCard?.cooking?.methods).map(display),
      profile: cleanText(rawCard?.cooking?.profile || ""),
    },
    composition: composition.map((part, index) => ({
      name: display(cleanText(part?.name || localize({ en: "Ingredient", zh: "食材", nl: "Ingrediënt" }, targetLanguage))),
      estimatedPercent: cleanPercent(part?.estimatedPercent, index === 0 ? 50 : 10),
      role: cleanText(part?.role || "component"),
      optional: Boolean(part?.optional),
    })),
    basicTaste: cardTextList(rawCard?.basicTaste).map(display),
    distinctiveFlavorSources: cardTextList(rawCard?.distinctiveFlavorSources).map(display),
    texture: cardTextList(rawCard?.texture).map(display),
    watchOuts: cardTextList(rawCard?.watchOuts).map(display),
    visualDisclaimer: cleanText(rawCard?.visualDisclaimer || fallbackMessage[targetLanguage] || fallbackMessage.en),
    iconTags: [{ id: "ai-generated", icon: "AI", label: fallbackMessage[targetLanguage] || fallbackMessage.en }],
    metadataSource: "ai-fallback",
    verified: false,
  };
}

function aiFallbackEnabled(env) {
  return env?.DISHKAI_ENABLE_AI_FALLBACK === "true";
}

async function buildAiFallbackCards(unmatchedItems, targetLanguage, env) {
  const cards = new Map();
  if (!aiFallbackEnabled(env) || !unmatchedItems.length) return { cards, source: "none" };
  await processMenuBatches(unmatchedItems, {
    maxRows: AI_FALLBACK_BATCH_ITEMS,
    lengthOf: item => JSON.stringify([item.originalName, item.cleanName, item.possibleCategory]).length,
    async request(batch, deadline) {
      const parsed = await runRemoteMenuJson(buildAiFallbackPrompt(batch, targetLanguage), env, {
        maxTokens: Math.min(3500, 650 + batch.length * 350),
        temperature: 0.25,
        responseFormat: AI_FALLBACK_RESPONSE_FORMAT,
        deadline,
      });
      for (const card of parsed.cards) {
        const orderIndex = Number(card?.orderIndex);
        const item = batch.find(candidate => candidate.orderIndex === orderIndex);
        if (item) cards.set(orderIndex, cleanAiFallbackCard(card, item, targetLanguage));
      }
    },
  });
  return { cards, source: cards.size ? "openai" : "none", model: cards.size ? MENU_MODEL : undefined };
}

export async function analyzeMenuText({ menuText, sourceLanguage = "auto", targetLanguage = "en", progressive = false, env }) {
  const cleanMenuText = String(menuText || "").trim();
  if (!cleanMenuText) {
    return {
      ok: false,
      error: "No menu items were found. Please paste clearer menu text.",
      sourceLanguage,
      targetLanguage,
      items: [],
      unmatchedItems: [],
    };
  }

  // A plain list of exact gallery names is already an ordered menu. Keep the
  // entire section together for AI extraction if any line needs context.
  const lines = progressive ? splitMenuText(cleanMenuText) : [];
  const allKnown = lines.length && lines.every(item => findGalleryDish([item.originalName]));
  const extraction = allKnown
    ? { items: lines, extractionSource: "local-parser" }
    : await extractItems(cleanMenuText, sourceLanguage, targetLanguage, env);
  return buildMenuAnalysis({
    sourceLanguage,
    targetLanguage,
    extraction,
    progressive,
    env,
  });
}

// Only the matched cards travel to the browser. Alternate languages share
// images, IDs, provenance and other invariant fields with the selected card.
function localizedCards(language, build) {
  const card = build(language);
  const translations = {};
  for (const other of ["en", "zh", "nl"]) {
    if (other === language) continue;
    const variant = build(other);
    translations[other] = Object.fromEntries(Object.entries(variant)
      .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(card[key])));
  }
  return { card, translations };
}

function hasDishImage(card) {
  return [card.imagePath, card.thumbPath].some(path =>
    /^\/?assets\/dishes\/(?:main|thumb|fallback)\/[\w-]+\.webp$/i.test(path));
}

// The image service accepts culinary details, never a free-form image prompt.
// For existing guides use stored fields only, including the specific matched
// alias (e.g. sweet potato fries) when the guide covers several variants.
function storedIllustration(item) {
  const card = { ...item.card, ...item.translations?.en };
  const guide = universalMenuItems.find(entry => entry.id === item.matchedUniversalId);
  const alias = guide?.aliases.find(name => normalizeName(name) === item.normalizedName);
  if (guide && !alias) return null;
  const name = guide?.illustrationAliases?.find(group => group.includes(alias))?.[0] || alias || card.familiarName;
  if (guide?.id === "universal-drink" || guide?.id === "universal-dessert") {
    if (/^(desserts?|sweets?|nagerecht|toetje|dessert van de dag|dessert du jour|drinks?|beverages?|drank|drankjes|boissons?)$/.test(alias)) return null;
    return { name, description: card.familiarName, components: [], textures: [] };
  }
  return {
    name,
    description: card.shortDescription,
    components: card.composition.map(part => part.name),
    textures: card.texture,
  };
}

async function buildMenuAnalysis({ sourceLanguage, targetLanguage, extraction, progressive, env }) {
  const matchedItems = extraction.items.map((item) => {
    const match = findBestAliasMatch(item);
    const dish = match.alias ? dishById.get(match.alias.dishId) : null;
    if (!dish) {
      const universalMatch = findUniversalMenuItem(item);
      if (universalMatch.item) {
        return {
          ...item,
          normalizedName: universalMatch.normalizedName,
          matchedCandidate: universalMatch.matchedCandidate,
          matchCandidates: universalMatch.candidateNames,
          matchedDishId: null,
          matchedUniversalId: universalMatch.item.id,
          matchStatus: "universal",
          matchConfidence: universalMatch.confidence,
          ...localizedCards(targetLanguage, (lang) => universalMenuCard(universalMatch.item, item, lang)),
        };
      }
      return {
        ...item,
        normalizedName: match.normalizedName,
        matchedCandidate: match.matchedCandidate,
        matchCandidates: match.candidateNames,
        matchedDishId: null,
        matchStatus: "unmatched",
        matchConfidence: 0,
        ...localizedCards(targetLanguage, (lang) => unmatchedCard(item, lang)),
      };
    }
    return {
      ...item,
      normalizedName: match.normalizedName,
      matchedCandidate: match.matchedCandidate,
      matchCandidates: match.candidateNames,
      matchedDishId: dish.id,
      matchStatus: "matched",
      matchConfidence: match.confidence,
      ...localizedCards(targetLanguage, (lang) => buildCard(dish, item.originalName, lang)),
    };
  });
  // A refusal or other extraction failure must not trigger a second AI phase.
  const bridge = String(env?.DISHKAI_MENU_BRIDGE_SECRET || "").trim();
  const generate = progressive && /^[!-~]{32,256}$/.test(bridge);
  if (generate && extraction.extractionSource.startsWith("openai")) {
    const tickets = new Map();
    for (const item of matchedItems) {
      if (extraction.localOrderIndices?.has(item.orderIndex) || hasDishImage(item.card)) continue;
      const name = item.cleanName || item.originalName;
      if (!name || [name, item.originalName].some(value =>
        value.length > 1800 || /[\r\n]/.test(value) || containsObviousPersonalData(value))) continue;
      const write = item.matchStatus === "unmatched";
      const input = write ? name : storedIllustration(item);
      // The shared single-use ticket has a bounded wire format. Never cut a
      // name mid-word or sign only the prefix of an ambiguous menu line.
      if (!input || JSON.stringify(input).length > 1800) continue;
      const operation = write ? "card" : "image";
      const id = operation + ":" + (write ? name.normalize("NFKC").toLowerCase().replace(/\s+/g, " ") : JSON.stringify(input));
      if (!tickets.has(id)) {
        const ticket = await issueTicket(bridge, operation, input);
        tickets.set(id, write ? ticket : await bindGalleryName(bridge, input.name, ticket, "guide"));
      }
      item[write ? "generationTicket" : "imageTicket"] = tickets.get(id);
    }
  }
  const aiFallback = generate || !extraction.extractionSource.startsWith("openai") ? { cards: new Map(), source: "none" } : await buildAiFallbackCards(
    matchedItems.filter(item => item.matchStatus === "unmatched" && !hasDishImage(item.card)
      && !extraction.localOrderIndices?.has(item.orderIndex)),
    targetLanguage,
    env,
  );
  const items = matchedItems.map((item) => {
    const aiCard = aiFallback.cards.get(item.orderIndex);
    if (!aiCard) return item;
    return {
      ...item,
      matchStatus: "ai-generated",
      matchConfidence: 0.35,
      translations: undefined, // Live estimates only exist in the requested language.
      card: aiCard,
    };
  });

  return {
    ok: true,
    sourceLanguage,
    targetLanguage,
    extractionSource: extraction.extractionSource,
    model: extraction.model,
    aiFallbackSource: aiFallback.source,
    aiFallbackModel: aiFallback.model,
    transparency: {
      version: 1,
      extraction: { source: extraction.extractionSource, model: extraction.model || null },
      estimates: { source: aiFallback.source, model: aiFallback.model || null },
      generatedTextCount: items.filter((item) => item.card.contentOrigin === "ai-generated").length,
      restaurantConfirmed: false,
      marking: "declared-provenance-only",
    },
    privacy: {
      uploadedImagesStored: false,
      note: "DishKAI does not persist uploaded images or full menus. Online AI requests pass through MapKAI to OpenAI. Generated AI guides and illustrations are shared across scans without automatic expiry. Provider terms and retention policies also apply. Unknown dish contributions require a separate optional choice; new KV event records expire after 90 days.",
    },
    items,
    unmatchedItems: items.filter((item) => item.matchStatus === "unmatched"),
    aiGeneratedItems: items.filter((item) => item.matchStatus === "ai-generated"),
    universalItems: items.filter((item) => item.matchStatus === "universal"),
  };
}

export async function analyzeMenuImage({ image, sourceLanguage = "auto", targetLanguage = "en", progressive = false, env } = {}) {
  const started = Date.now();
  try {
    const extraction = await extractItemsFromImage(image, sourceLanguage, targetLanguage, env);
    if (!extraction.ok) {
      return {
        ok: false,
        statusCode: extraction.statusCode || 503,
        error: extraction.error,
        message: extraction.message,
        sourceLanguage,
        targetLanguage,
        items: [],
        unmatchedItems: [],
        privacy: {
          uploadedImagesStored: false,
          note: "Uploaded menu images are processed temporarily and are not permanently stored by default.",
        },
      };
    }

    if (!extraction.items.length) {
      return {
        ok: false,
        statusCode: 400,
        error: "NO_MENU_ITEMS_FOUND",
        message: "No menu items were found in the image. Please try a clearer photo or paste menu text.",
        sourceLanguage,
        targetLanguage,
        items: [],
        unmatchedItems: [],
        privacy: {
          uploadedImagesStored: false,
          note: "Uploaded menu images are processed temporarily and are not permanently stored by default.",
        },
      };
    }

    return buildMenuAnalysis({
      sourceLanguage,
      targetLanguage,
      extraction,
      progressive,
      env,
    });
  } catch (error) {
    console.warn("DishKAI menu photo analysis failed", {
      code: error?.code || "IMAGE_ANALYSIS_FAILED",
      elapsedMs: Date.now() - started,
    });
    const statusByCode = {
      IMAGE_REQUIRED: 400,
      IMAGE_TOO_LARGE: 413,
      UNSUPPORTED_IMAGE_TYPE: 415,
    };
    return {
      ok: false,
      statusCode: statusByCode[error?.code] || error?.statusCode || 502,
      error: error?.code || "IMAGE_ANALYSIS_FAILED",
      message: error?.message || "Image analysis failed. Please try a clearer photo or paste menu text.",
      sourceLanguage,
      targetLanguage,
      items: [],
      unmatchedItems: [],
      privacy: {
        uploadedImagesStored: false,
        note: "Uploaded menu images are processed temporarily and are not permanently stored by default.",
      },
    };
  }
}
