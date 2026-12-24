import assert from "node:assert/strict";
import { analyzeMenuText } from "../functions/_shared/menu-analysis.js";
import { verifyTicket } from "../functions/_shared/dish-ticket.js";
import { onRequest } from "../functions/api/generate-dish.js";

const secret = "local-testing-only-bridge-placeholder";
const env = { DISHKAI_MENU_BRIDGE_SECRET: secret };
const names = ["Carbonara", "Lemon Quince Cloudcake", "Lemon Quince Cloudcake", "user@example.com"];
const input = { menuText: names.join("\n"), env, progressive: true };
let calls = 0;
globalThis.fetch = async () => {
  calls++;
  const items = names.map((originalName, i) => ({ orderIndex: i + 1, originalName, cleanName: originalName }));
  return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ items }) } }] });
};
const { items } = await analyzeMenuText(input);
assert.equal(calls, 1);
assert.ok(!items[0].generationTicket);
assert.ok(!items[3].generationTicket);
const ticket = items[1].generationTicket;
assert.equal((await verifyTicket(secret, ticket)).dish, names[1]);
assert.deepEqual(items[2].generationTicket, ticket);
const post = (body, origin = "https://www.dishkai.com") => onRequest({ env, request: new Request("https://www.dishkai.com/api/generate-dish", {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
}) });
assert.equal((await post(ticket, "https://other.invalid")).status, 403);
assert.equal((await post({ ...ticket, payload: "anything" })).status, 403);
assert.equal(calls, 1);
globalThis.fetch = async (url, init) => {
  assert.equal(url, "https://www.mapkai.com/api/dishkai/generate-dish");
  assert.deepEqual(JSON.parse(init.body), ticket);
  return Response.json({ ok: true });
};
assert.equal((await post({ ...ticket, prompt: "ignored" })).status, 200);
globalThis.fetch = async () => Response.json({ choices: [{ finish_reason: "content_filter" }] });
const refused = await analyzeMenuText(input);
assert.ok(refused.items.every(item => !item.generationTicket));
console.log("Passed generation routing, duplicate names, privacy, origin, signature and refusal checks.");
