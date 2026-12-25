import { containsObviousPersonalData } from "./unmatched-dishes.js";

const prefix = "dishkai:gallery:v1:";
const encoder = new TextEncoder();
const hex = buffer => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, "0")).join("");
const pending = new Map();

function galleryKey(secret) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function dishId(key, kind, name) {
  if (typeof name !== "string" || !name.trim() || containsObviousPersonalData(name)) return null;
  const normalized = name.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
  return hex(await crypto.subtle.sign("HMAC", key, encoder.encode(prefix + kind + ":" + normalized)));
}

// Regenerating a guide may change its translation without changing the dish.
// Bind its original, signed menu name to this specific upstream image ticket.
// Neither the name nor the ticket goes into the persistent record.
const proofInput = (id, ticket) => encoder.encode(prefix + "ticket:" + id + ":" + ticket.payload);

export async function bindGalleryName(secret, name, ticket, kind = "menu") {
  const key = await galleryKey(secret);
  const id = await dishId(key, kind, name);
  if (!id) throw new Error("Missing dish identity");
  const proof = await crypto.subtle.sign("HMAC", key, proofInput(id, ticket));
  return { payload: ticket.payload, signature: ticket.signature, gallery: { id, proof: btoa(String.fromCharCode(...new Uint8Array(proof))) } };
}

export async function galleryIdentity(secret, ticket, dish) {
  const key = await galleryKey(secret);
  if (ticket.gallery === undefined) {
    // Previously issued tickets can still finish. Removing the binding from a
    // new ticket must never let a translated name populate a curated key.
    return dishId(key, "legacy", dish?.name);
  }
  const { id, proof } = ticket.gallery || {};
  if (typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id) || typeof proof !== "string" || proof.length !== 44) return null;
  try {
    const bytes = Uint8Array.from(atob(proof), c => c.charCodeAt(0));
    return await crypto.subtle.verify("HMAC", key, bytes, proofInput(id, ticket)) ? id : null;
  } catch { return null; }
}

// Validate the still-image container without re-encoding the provider's WebP.
// Check the stored digest as well, so damaged bytes never become a gallery hit.
async function imageDigest(image) {
  if (typeof image !== "string" || image.length > 2800000 || image.length % 4 ||
      !/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(image)) return null;
  const binary = atob(image);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const size = i => view.getUint32(i, true);
  if (binary.length < 30 || size(4) !== binary.length - 8 || !/^WEBPVP8[ LX]$/.test(binary.slice(8, 16))) return null;
  let still = false;
  for (let i = 12; i < bytes.length;) {
    if (i + 8 > bytes.length) return null;
    const type = binary.slice(i, i + 4);
    const length = size(i + 4);
    const data = i + 8;
    i = data + length + (length % 2);
    if (i > bytes.length || type === "ANIM" || type === "ANMF") return null;
    if (type === "VP8X" && (length !== 10 || bytes[data] & 2)) return null;
    if (type === "VP8 " || type === "VP8L") {
      if (still || (type === "VP8 " ? length <= 10 || binary.slice(data + 3, data + 6) !== "\x9d\x01\x2a"
        : length <= 5 || bytes[data] !== 0x2f)) return null;
      still = true;
    }
  }
  return still ? hex(await crypto.subtle.digest("SHA-256", bytes)) : null;
}

function result(image, imageSource, imageStored) {
  return { status: 200, data: { ok: true, image, imageOrigin: "ai-generated", imageSource, imageStored, verified: false } };
}

async function lookup(store, key) {
  try {
    const record = await store?.get(key, "json");
    if (record?.imageOrigin === "ai-generated" && record.verified === false && record.contentType === "image/webp" &&
        record.sha256 && record.sha256 === await imageDigest(record.image)) return record.image;
  } catch { /* A storage outage must not block the rest of the menu. */ }
  return null;
}

async function createImage(store, key, generate) {
  const { status, data } = await generate();
  if (status !== 200 || !data?.ok) return { status: status === 200 ? 502 : status };
  const sha256 = await imageDigest(data.image);
  if (!sha256) return { status: 502 };
  let saved = false;
  if (store) {
    try {
      await store.put(key, JSON.stringify({
        imageOrigin: "ai-generated", verified: false, contentType: "image/webp",
        createdAt: Date.now(), sha256, image: data.image,
      }));
      saved = true;
    } catch { /* Keep the marked live illustration available even if saving fails. */ }
  }
  return result(data.image, "generated-live", saved);
}

export async function getOrGenerateImage(env, id, onlyStored, generate) {
  const store = env.DISHKAI_GENERATED_IMAGES || env.DISHKAI_UNMATCHED_DISHES;
  const key = prefix + id;
  const image = await lookup(store, key);
  if (image) return result(image, "generated-gallery", true);
  if (onlyStored) return { status: 404 };

  // Merge overlapping requests in this worker. Only plain JSON crosses requests.
  if (pending.has(key)) return pending.get(key);
  const work = createImage(store, key, generate).finally(() => pending.delete(key));
  pending.set(key, work);
  return work;
}
