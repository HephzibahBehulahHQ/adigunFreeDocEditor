import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const pages = ["index.html", "sheets.html", "slides.html", "pdf.html", "ai.html"];

test("public Overview remains accessible and Studio opens the account gate", async () => {
  const { JSDOM } = await import("jsdom");
  const source = await readFile(new URL("../cloudflare/product-account-ui.mjs", import.meta.url), "utf8");
  const dom = new JSDOM('<div id="product-overview"></div><main></main>', {
    url: "https://example.test/", runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    window.fetch = async () => ({ ok: true, json: async () => ({ step: "guest", remainingMs: 0 }) });
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    window.HTMLDialogElement.prototype.close = function () { this.open = false; };
    window.eval(source.replace("export function", "function"));
    await new Promise(resolve => setImmediate(resolve));
    const launchers = window.document.querySelectorAll("body > .powerlab-account-launch");
    assert.equal(launchers.length, 1);
    const [launcher] = launchers;
    assert.equal(launcher.getAttribute("aria-label"), "Sign in");
    assert.equal(launcher.textContent, "Sign in");
    assert.ok(launcher.querySelector("svg"));
    const styles = await readFile(new URL("../cloudflare/product-account-ui.css",import.meta.url), "utf8");
    assert.match(styles, /\.powerlab-account-launch\s*\{\s*position:\s*fixed/);
    const dialog = window.document.querySelector(".product-account");
    assert.equal(window.document.querySelector("main").inert, true);
    assert.equal(dialog.open, false);
    launcher.click();
    assert.equal(dialog.open, true);
    const close = dialog.querySelector("[data-close]");
    assert.equal(close.hidden, false);
    close.click();
    assert.equal(dialog.open, false);
    window.document.querySelector("#product-overview").hidden = true;
    window.dispatchEvent(new window.HashChangeEvent("hashchange"));
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(dialog.open, true);
    assert.equal(close.hidden, true);
    const back = dialog.querySelector("[data-overview]");
    assert.equal(back.hidden, false);
    assert.equal(back.getAttribute("href"), "#overview");
    window.document.querySelector("#product-overview").hidden = false;
    window.dispatchEvent(new window.HashChangeEvent("hashchange"));
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(dialog.open, false);
    assert.equal(window.document.querySelector("main").inert, true);
  } finally {
    dom.window.close();
  }
});

test("opening the account dialog before session restoration keeps it open", async () => {
  const { JSDOM } = await import("jsdom");
  const source = await readFile(new URL("../cloudflare/product-account-ui.mjs", import.meta.url), "utf8");
  const dom = new JSDOM('<div id="product-overview"></div><main></main>', {
    url: "https://example.test/", runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    let restoreSession;
    window.fetch = () => new Promise(resolve => { restoreSession = resolve; });
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    window.HTMLDialogElement.prototype.close = function () { this.open = false; };
    window.eval(source.replace("export function", "function"));
    const dialog = window.document.querySelector(".product-account");
    window.document.querySelector(".powerlab-account-launch").click();
    assert.equal(dialog.open, true);
    restoreSession({ ok: true, json: async () => ({ step: "signed-in",remainingMs:30000,serverNow:1000,expiresAt:31000,storageScope:"a".repeat(64),storageKey:"b".repeat(64) }) });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(dialog.open, true);
    assert.equal(dialog.querySelector("[data-signout]").hidden, false);
    assert.equal(dialog.querySelector("form").hidden, true);
  } finally {
    dom.window.close();
  }
});

test("a delayed initial session response leaves an active guest trial unlocked", async () => {
  const { JSDOM } = await import("jsdom");
  const source = await readFile(new URL("../cloudflare/product-account-ui.mjs", import.meta.url), "utf8");
  const dom = new JSDOM("<main></main>", { url: "https://example.test/", runScripts: "outside-only" });
  try {
    const { window } = dom;
    let restoreSession;
    const response = (remainingMs, trialAvailable) => ({
      ok: true, json: async () => ({ step: "guest", remainingMs, trialAvailable,...(remainingMs>0?{serverNow:1000,expiresAt:1000+remainingMs}:{}) }),
    });
    let calls=0;
    window.fetch = (_, request) => calls++>0
      ? Promise.resolve(response(240000, false))
      : new Promise(resolve => { restoreSession = resolve; });
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    window.HTMLDialogElement.prototype.close = function () { this.open = false; };
    window.eval(source.replace("export function", "function"));
    window.document.querySelector(".powerlab-account-launch").click();
    window.document.querySelector("[data-guest]").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(window.document.querySelector("main").inert, false);
    restoreSession(response(0, true));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(window.document.querySelector("main").inert, false);
    assert.equal(window.document.querySelector("dialog").open, false);
  } finally {
    dom.window.close();
  }
});

test("historical source keeps its footer but is excluded from private production staging", async () => {
  const staging = await readFile(new URL("../scripts/stage-account-preview.mjs",import.meta.url), "utf8");
  assert.ok(!staging.includes('"company-footer.js"'));
  assert.ok(staging.includes('stageRebuild'));
  assert.ok(staging.includes('await rm(output,{recursive:true,force:true})')); 

  for (const page of pages) {
    const html = await readFile(new URL("../"+page,import.meta.url), "utf8");
    assert.ok(html.includes('src="./company-footer.js"'), `${page} loads the shared footer`);
  }

  const footer = await readFile(new URL("../company-footer.js",import.meta.url), "utf8");
  assert.ok(footer.includes("./assets/hb-official.jpg"));
  assert.ok(footer.includes("mailto:isaacadigunoluwole@gmail.com"));
});


test("suite preferences sync the theme with the Docs workspace across pages", async () => {
  const { JSDOM } = await import("jsdom");
  const staging = await readFile(new URL("../scripts/stage-account-preview.mjs",import.meta.url), "utf8");
  assert.ok(!staging.includes('"suite-preferences.js"')); 
  for (const page of ["sheets.html", "slides.html", "pdf.html", "ai.html"]) {
    const html = await readFile(new URL("../"+page,import.meta.url), "utf8");
    assert.match(html, /suite-preferences\.js/);
    assert.match(html, /suite-theme-toggle/);
    assert.match(html, /class="suite-page/);
  }
  const dom = new JSDOM('<meta name="theme-color" content="#0b1220"><button id="suite-theme-toggle"></button>', { url: "https://example.test/", runScripts: "outside-only" });
  const source = await readFile(new URL("../suite-preferences.js",import.meta.url), "utf8");
  dom.window.eval(source);
  const button = dom.window.document.querySelector("#suite-theme-toggle");
  button.click();
  assert.equal(dom.window.document.documentElement.dataset.theme, "dark");
  assert.equal(dom.window.localStorage.getItem("adigun-theme"), "dark");
  assert.equal(button.getAttribute("aria-pressed"), "true");
  dom.window.dispatchEvent(new dom.window.StorageEvent("storage", { key: "adigun-theme", newValue: "light" }));
  assert.equal(dom.window.document.documentElement.dataset.theme, "light");
});

test("suite ribbon arrows move focus without changing the open command group", async () => {
  const { JSDOM } = await import("jsdom");
  const html = await readFile(new URL("../pdf.html",import.meta.url), "utf8");
  const source = await readFile(new URL("../suite-preferences.js",import.meta.url), "utf8");
  const dom = new JSDOM(html, { url: "https://example.test/pdf", runScripts: "outside-only" });
  try {
    const { window } = dom;
    window.ResizeObserver = class { observe() {} };
    window.matchMedia = () => ({ matches: false, addEventListener() {} });
    window.eval(source);
    const tabs = [...window.document.querySelectorAll(".suite-ribbon .command-menu > summary")];
    const press = key => window.document.activeElement.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    tabs[0].focus();
    assert.equal(press("ArrowLeft"), false);
    assert.equal(window.document.activeElement, tabs.at(-1));
    press("Home");
    assert.equal(window.document.activeElement, tabs[0]);
    press("ArrowRight");
    assert.equal(window.document.activeElement, tabs[1]);
    assert.equal(tabs[0].parentElement.open, true);
    assert.equal(tabs[1].parentElement.open, false);
    window.document.querySelector("#pdf-add").focus();
    assert.equal(press("Escape"), false);
    assert.equal(tabs[0].parentElement.open, false);
    assert.equal(window.document.activeElement, tabs[0]);
    assert.equal(press("ArrowDown"), false);
    assert.equal(tabs[0].parentElement.open, true);
    assert.equal(window.document.activeElement.id, "pdf-add");
    const menu = window.document.querySelector(".suite-menu-toggle");
    const drawer = window.document.querySelector("#suite-navigation");
    const drawerOpen = drawer.querySelector(".suite-file-open button");
    const ribbonOpen = window.document.querySelector("#pdf-add");
    assert.equal(drawerOpen.textContent, ribbonOpen.textContent);
    ribbonOpen.disabled = true;
    await Promise.resolve();
    assert.equal(drawerOpen.disabled, true);
    ribbonOpen.disabled = false;
    await Promise.resolve();
    assert.equal(drawerOpen.disabled, false);
    drawer.showModal = () => { drawer.open = true; };
    drawer.close = () => {
      drawer.open = false;
      drawer.dispatchEvent(new window.Event("close"));
    };
    drawer.getBoundingClientRect = () => ({ left: 8, top: 8, right: 382, bottom: 800 });
    menu.click();
    drawer.dispatchEvent(new window.MouseEvent("click", { clientX: 20, clientY: 20 }));
    assert.equal(drawer.open, true);
    drawer.dispatchEvent(new window.MouseEvent("click", { clientX: 4, clientY: 20 }));
    assert.equal(drawer.open, false);
    assert.equal(menu.getAttribute("aria-expanded"), "false");
    assert.equal(window.document.activeElement, menu);
  } finally { dom.window.close(); }
});

test("missing, zero, nonfinite or expired signed-in lifetimes never unlock classic routes",async()=>{
 const{JSDOM}=await import('jsdom');const source=await readFile(new URL('../cloudflare/product-account-ui.mjs',import.meta.url),'utf8');
 for(const data of [{step:'signed-in'},{step:'signed-in',remainingMs:0},{step:'signed-in',remainingMs:30000},{step:'signed-in',remainingMs:Infinity,serverNow:1000,expiresAt:31000},{step:'signed-in',remainingMs:30000,serverNow:31000,expiresAt:1000}]){
  const dom=new JSDOM('<header class="sheets-header"><input id="file-name"><button class="fd-bot-launcher">Help</button></header><main></main><dialog id="native-edit"></dialog><footer class="hb-company-footer"></footer>',{url:'https://example.test/sheets.html',runScripts:'outside-only'});
  try{const w=dom.window;w.fetch=async()=>({ok:true,json:async()=>data});w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};w.eval(source.replace('export function','function'));await new Promise(r=>setImmediate(r));assert.equal(w.document.querySelector('main').inert,true);assert.equal(w.document.querySelector('#file-name').inert,true);assert.equal(w.document.querySelector('#native-edit').inert,true);assert.notEqual(w.document.querySelector('.fd-bot-launcher').inert,true);assert.notEqual(w.document.querySelector('footer').inert,true);assert.equal(w.document.querySelector('[data-signout]').hidden,true);assert.equal(w.document.querySelector('dialog.product-account').open,true);}finally{dom.window.close()}
 }
});
