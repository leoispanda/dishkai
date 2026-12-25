import { issueTicket, verifyTicket } from "./dish-ticket.js";
import { findGalleryImage } from "./dish-gallery.js";
import { bindGalleryName } from "./generated-gallery.js";
import { containsObviousPersonalData } from "./unmatched-dishes.js";

const prefix = "dishkai:guides:v1:";
const languages = ["en", "zh", "nl"];
const pending = new Map();
const encoder = new TextEncoder();
const origin = {
  metadataSource: "ai-fallback", contentOrigin: "ai-generated",
  verified: false, restaurantConfirmed: false,
};

function hasOrigin(value) {
  return Object.entries(origin).every(([key, expected]) => value?.[key] === expected);
}

function text(value) {
  if (typeof value !== "string" || !value.trim() || containsObviousPersonalData(value) ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]|<\/?[a-z][^>]*>/i.test(value)) {
    throw new TypeError("Invalid guide field");
  }
  return value.trim();
}

function list(value) {
  if (!Array.isArray(value)) throw new TypeError("Invalid guide list");
  return value.map(text);
}

// The provider's response and the library are both untrusted inputs. Copy only
// diner-facing fields, never a menu row, prompt, gallery URL or bearer ticket.
function cleanCard(card) {
  if (!hasOrigin(card)) throw new TypeError("Missing estimate provenance");
  const clean = {
    ...origin, imageOrigin: "none", allergenStatus: "not-restaurant-confirmed",
    familiarName: text(card.familiarName),
    shortDescription: text(card.shortDescription),
    orderVerdict: text(card.orderVerdict),
  };
  if (card.cuisineName) clean.cuisineName = text(card.cuisineName);
  if (card.cooking) {
    clean.cooking = { methods: list(card.cooking.methods), profile: text(card.cooking.profile) };
  }
  if (card.composition !== undefined) {
    if (!Array.isArray(card.composition)) throw new TypeError("Invalid guide composition");
    clean.composition = card.composition.map(({ name, estimatedPercent }) => {
      if (!Number.isFinite(estimatedPercent) || estimatedPercent < 0 || estimatedPercent > 100) {
        throw new TypeError("Invalid guide percentage");
      }
      return { name: text(name), estimatedPercent };
    });
  }
  for (const field of ["basicTaste", "distinctiveFlavorSources", "texture", "watchOuts", "dietaryNotes"]) {
    if (card[field] !== undefined) clean[field] = list(card[field]);
  }
  return clean;
}

function cleanCards(cards) {
  return Object.fromEntries(languages.map(lang => [lang, cleanCard(cards?.[lang])]));
}

// Keep normalized source names out of KV keys. Authenticate records separately
// from gallery identifiers and job tickets, including the dish they belong to.
async function guideLocation(secret, name) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const normalized = name.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(prefix + "name:" + normalized));
  const id = prefix + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  const message = record => encoder.encode(id + ":record:" + JSON.stringify(record));
  return { id, key, message };
}

async function readGuide(store, { id, key, message }) {
  try {
    const saved = await store?.get(id, "json");
    if (!hasOrigin(saved) || saved.matchStatus !== "ai-generated" || typeof saved.imageEligible !== "boolean" ||
        typeof saved.mac !== "string" || saved.mac.length !== 44) return null;
    const { mac, ...record } = saved;
    const signature = Uint8Array.from(atob(mac), c => c.charCodeAt(0));
    if (!await crypto.subtle.verify("HMAC", key, signature, message(record))) return null;
    return { cards: cleanCards(record.cards), imageEligible: record.imageEligible };
  } catch { return null; }
}

async function saveGuide(store, { id, key, message }, cards, imageEligible) {
  if (!store) return false;
  try {
    const record = { ...origin, matchStatus: "ai-generated", createdAt: Date.now(), cards, imageEligible };
    const hash = await crypto.subtle.sign("HMAC", key, message(record));
    const mac = btoa(String.fromCharCode(...new Uint8Array(hash)));
    await store.put(id, JSON.stringify({ ...record, mac }));
    return true;
  } catch { return false; }
}

async function createGuide(secret, store, location, generate) {
  const { status, data } = await generate();
  if (status !== 200 || !data?.ok) return { status: status === 200 ? 502 : status };
  let cards;
  try { cards = cleanCards(data.cards); } catch { return { status: 502 }; }
  const imageJob = data.imageTicket && await verifyTicket(secret, data.imageTicket);
  const imageEligible = imageJob?.operation === "image";
  const guideStored = await saveGuide(store, location, cards, imageEligible);
  return {
    cards, guideStored, imageEligible, guideSource: "generated-live",
    imageTicket: imageEligible ? data.imageTicket : undefined,
  };
}

async function presentGuide(secret, name, guide) {
  const { cards, guideStored, guideSource } = guide;
  const data = { ok: true, ...origin, matchStatus: "ai-generated", cards, guideStored, guideSource };
  // Check again on every read so a subsequently reviewed asset takes priority.
  const image = findGalleryImage(languages.map(lang => cards[lang].familiarName));
  if (image) {
    data.galleryImage = image;
  } else if (guide.imageEligible) {
    let ticket = guide.imageTicket;
    if (!ticket) {
      // The previous ticket was single-use. Rebuild only the signed culinary
      // fields from the authenticated guide, never from browser parameters.
      const card = cards.en;
      const dish = {
        name: card.familiarName, description: card.shortDescription,
        components: (card.composition || []).map(part => part.name), textures: card.texture || [],
      };
      // Keep the full text in the guide. Optional illustration details may
      // exceed the ticket envelope, even when the dish name fits by itself.
      for (const field of ["textures", "components", "description"]) {
        if (JSON.stringify(dish).length <= 1800) break;
        dish[field] = field === "description" ? "" : [];
      }
      if (JSON.stringify(dish).length <= 1800) ticket = await issueTicket(secret, "image", dish);
    }
    if (ticket) data.imageTicket = await bindGalleryName(secret, name, ticket);
  }
  return { status: 200, data };
}

export async function getOrGenerateGuide(env, name, onlyStored, generate) {
  if (typeof name !== "string" || !name.trim() || /[\r\n]/.test(name) || containsObviousPersonalData(name)) return { status: 403 };
  const secret = env.DISHKAI_MENU_BRIDGE_SECRET;
  const store = env.DISHKAI_GENERATED_GUIDES || env.DISHKAI_UNMATCHED_DISHES;
  const location = await guideLocation(secret, name);
  const saved = await readGuide(store, location);
  if (saved) return presentGuide(secret, name, { ...saved, guideStored: true, guideSource: "generated-library" });
  if (onlyStored) return { status: 404 };

  // Share the guide across overlapping scans, never a single-use image ticket.
  const joined = pending.has(location.id);
  if (!joined) {
    const work = createGuide(secret, store, location, generate).finally(() => pending.delete(location.id));
    pending.set(location.id, work);
  }
  const guide = await pending.get(location.id);
  if (guide.status) return guide;
  return presentGuide(secret, name, joined ? { ...guide, imageTicket: undefined } : guide);
}
