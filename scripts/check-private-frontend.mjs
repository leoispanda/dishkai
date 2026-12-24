import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";

const read = (name) => fs.readFile(new URL(`../${name}`, import.meta.url), "utf8");
const [script, html] = await Promise.all([read("script.js"), read("index.html")]);
for (const name of ["script.js", "index.html", "styles.css", "login.html"]) {
  assert.equal(await read(name), await read("public/" + name));
}
const version = JSON.parse(await read("package.json")).version;
assert.ok(script.includes("v" + version));
assert.ok(html.includes("script.js?v=" + version) && html.includes("styles.css?v=" + version));
assert.doesNotMatch(html + script, /type="password"|private-status|private-login|legalAccepted|session-checking|privateLogout|pdc-round/);
assert.match(html, /id="menuText"/);
assert.match(html, /id="menuImage"/);
assert.doesNotMatch(await read("login.html"), /type="password"/);

function classList(initial = []) {
  const values = new Set(initial);
  return {
    add: (...names) => names.forEach((name) => values.add(name)),
    remove: (...names) => names.forEach((name) => values.delete(name)),
    contains: (name) => values.has(name),
    toggle(name, force = !values.has(name)) { force ? values.add(name) : values.delete(name); },
  };
}

function makeDom(source) {
  const elements = new Map();
  const allElements = [];
  function node(id = "", properties = {}) {
    const element = {
      value: "", checked: false, disabled: false, hidden: false, innerHTML: "", textContent: "", dataset: {}, attributes: {}, events: {},
      classList: classList(), querySelectorAll: () => [], scrollIntoView() {}, focus() {},
      setAttribute(key, value) { this.attributes[key] = value; if (["src", "alt"].includes(key)) this[key] = value; },
      getAttribute(key) { return this.attributes[key] ?? null; },
      removeAttribute(key) { delete this.attributes[key]; },
      addEventListener(type, callback) { this.events[type] = callback; },
      ...properties,
    };
    if (id) elements.set(`#${id}`, element);
    allElements.push(element);
    return element;
  }
  for (const match of source.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const attributes = Object.fromEntries([...match[2].matchAll(/(?:^|\s)([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)].map((attribute) => [attribute[1], attribute[2] ?? attribute[3] ?? attribute[4] ?? ""]));
    const dataset = Object.fromEntries(Object.entries(attributes).filter(([key]) => key.startsWith("data-")).map(([key, value]) => [key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), value]));
    node(attributes.id || "", { attributes, dataset, tagName: match[1].toUpperCase() });
  }
  const languageButtons = allElements.filter((element) => Object.hasOwn(element.dataset, "loginLanguage"));
  const queryData = (selector) => {
    const dataAttribute = selector.match(/^\[data-([a-z-]+)\]$/);
    if (!dataAttribute) return [];
    const key = dataAttribute[1].replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    return allElements.filter((element) => Object.hasOwn(element.dataset, key));
  };
  const document = {
    title: "", documentElement: {}, body: { classList: classList(["session-checking"]) },
    querySelector: (selector) => elements.get(selector) || queryData(selector)[0] || null,
    querySelectorAll: queryData,
  };
  return { elements, languageButtons, document };
}

function makeEnvironment(source, { path = "/", search = "", storageValues = [], handler } = {}) {
  const dom = makeDom(source);
  const storage = new Map(storageValues);
  const requests = [];
  const redirects = [];
  const events = {};
  const timers = new Map();
  let responder = handler;
  const context = vm.createContext({
    console: { warn() {} }, URL, URLSearchParams, AbortController,
    localStorage: {
      getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key),
    },
    window: {
      location: { origin: "https://dishkai.test", pathname: path, search, hash: "", replace: (url) => redirects.push(url) },
      setTimeout(callback, delay) { const id = {}; timers.set(id, { callback, delay }); return id; },
      clearTimeout: (id) => timers.delete(id),
      addEventListener: (type, callback) => { events[type] = callback; },
    },
    document: dom.document,
    fetch: async (url, options) => { requests.push({ url, options }); return responder(url, options); },
  });
  return { ...dom, context, storage, requests, redirects, events, timers, respondWith: (value) => { responder = value; } };
}
const response = (status, result) => ({ ok: status >= 200 && status < 300, status, json: async () => result, text: async () => JSON.stringify(result) });
const flush = () => new Promise(setImmediate);
const main = makeEnvironment(html, {
  storageValues: [["dishkai-pdc-state", "old"], ["personalPdcCustomGroups", "old"], ["unrelated-preference", "keep"]],
  handler: () => response(200, { ok: true, items: [{ orderIndex: 1, matchStatus: "matched", originalName: "Pad Thai", card: {} }] }),
});
vm.runInContext(script, main.context);
await flush();
assert.equal(main.requests.length, 0);
assert.equal(main.storage.has("dishkai-pdc-state"), false);
assert.equal(main.storage.has("personalPdcCustomGroups"), false);
assert.equal(main.storage.get("unrelated-preference"), "keep");
assert.equal(main.elements.get("#appShell").hidden, false);
assert.equal(main.elements.get("#menuImage").disabled, false);
main.elements.get("#menuText").value = "Pad Thai";
await main.elements.get("#menuForm").events.submit({ preventDefault() {} });
assert.deepEqual(main.requests.map(r => r.url), ["/api/analyze-menu-text"]);
assert.match(main.elements.get("#visualMenuGrid").innerHTML, /Pad Thai/);
assert.equal(main.redirects.length, 0);
console.log("Public frontend, direct text submission, synchronized versions and preference checks passed.");
