import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";

const html = "<!doctype html><body><div id='product-overview'><div id='overview-bot-slot'></div></div><main>PRIVATE OPEN DOCUMENT CONTENT</main></body>";
const dom = new JSDOM(html, { url: "https://freedoc.example.test/", runScripts: "outside-only" });
const { window } = dom;
window.matchMedia = () => ({ matches: true, addEventListener() {} });
let request;
window.fetch = async (url, options) => {
  request = { url, options, body: JSON.parse(options.body) };
  return { ok: true, json: async () => ({ answer: "Use File → New document." }) };
};
const source = await readFile(new URL("../assistant-chat.js", import.meta.url), "utf8");
window.eval(source);

const launcher = window.document.querySelector(".fd-bot-launcher");
const panel = window.document.querySelector(".fd-bot-panel");
assert.equal(launcher.textContent, "Open Adigun BOT");
assert.equal(launcher.parentElement.id, "overview-bot-slot");
window.document.querySelector("#product-overview").hidden = true;
await new Promise(resolve => setImmediate(resolve));
assert.equal(launcher.parentElement, window.document.body);

const editor = new JSDOM("<body><header class='sheets-header'></header><main></main></body>", {
  url: "https://freedoc.example.test/sheets", runScripts: "outside-only",
});
try {
  let relayout;
  const desktop = { matches: true, addEventListener: (_, listener) => { relayout = listener; } };
  editor.window.matchMedia = query => { assert.equal(query, "(min-width:1051px)"); return desktop; };
  editor.window.eval(source);
  const dockedLauncher = editor.window.document.querySelector(".fd-bot-launcher");
  assert.equal(dockedLauncher.parentElement.tagName, "HEADER");
  desktop.matches = false;
  relayout();
  assert.equal(dockedLauncher.parentElement, editor.window.document.body);
} finally { editor.window.close(); }
assert.equal(panel.hidden, true);
launcher.click();
assert.equal(panel.hidden, false);
assert.equal(panel.querySelectorAll("input[type=url], input[type=password]").length, 0, "public users do not configure relay endpoints or credentials");
const consent = panel.querySelector("input[type=checkbox]:not(.fd-bot-save input)");
const question = panel.querySelector("textarea");
const form = panel.querySelector("form");
question.value = "How do I start a document?";
form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
await new Promise((resolve) => setTimeout(resolve, 0));
assert.equal(request, undefined, "the assistant sends nothing without per-send consent");
consent.checked = true;
form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
await new Promise((resolve) => setTimeout(resolve, 0));
assert.equal(request.url.href, "https://freedoc.example.test/api/bot");
assert.equal(request.body.consent, true);
assert.equal(request.body.language, "en");
assert.deepEqual(request.body.messages, [{ role: "user", content: "How do I start a document?" }]);
assert.equal(JSON.stringify(request.body).includes("PRIVATE OPEN DOCUMENT CONTENT"), false);
assert.equal(consent.checked, false, "consent resets after each send");
assert.equal(panel.querySelector(".fd-bot-reply").textContent, "Use File → New document.");
window.close();
console.log("Floating bot requires per-message consent and sends only explicitly typed chat text.");
