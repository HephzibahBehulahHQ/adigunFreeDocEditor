import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { bindPdfRedaction } from "../pdf-redact.js";

test("redaction preview and export use the same source rotation and mask", async () => {
  const html = await readFile(new URL("../pdf.html", import.meta.url), "utf8");
  const { window } = new JSDOM(html);
  const { document } = window;
  Object.assign(globalThis, { window, document, Option: window.Option });
  try {
    const rotations = [];
    const masks = [];
    const maskedPages = [];
    let renderedPage;
    const outputSizes = [];
    window.HTMLCanvasElement.prototype.getContext = () => ({ fillRect: (...rect) => {
      masks.push(rect);
      maskedPages.push(renderedPage);
    } });
    window.HTMLCanvasElement.prototype.toBlob = callback => callback(new Blob(["fake PNG"]));
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    let downloads = 0;
    window.HTMLAnchorElement.prototype.click = function () { downloads++; };
    window.pdfjsLib = { GlobalWorkerOptions: {}, getDocument: () => ({
      promise: Promise.resolve({ numPages: 2, getPage: async page => ({
        rotate: 0,
        getViewport: ({ scale, rotation }) => ({ rotation, width: 200 * scale, height: 100 * scale }),
        render: ({ viewport }) => {
          renderedPage = page;
          rotations.push(viewport.rotation);
          return { promise: Promise.resolve() };
        },
        cleanup() {},
      }) }),
    }) };
    window.PDFLib = { PDFDocument: { create: async () => ({
      embedPng: async () => ({}),
      addPage: size => { outputSizes.push(size); return { drawImage() {} }; },
      save: async () => new Uint8Array(),
    }) } };
    bindPdfRedaction([{ rotation: 90, file: { name: "scan.pdf", arrayBuffer: async () => new ArrayBuffer(0) } }],
      () => ({ index: 0, page: 1 }));
    const launcher = document.querySelector("#pdf-redact");
    launcher.disabled = false;
    launcher.click();
    await new Promise(resolve => setImmediate(resolve));
    const dialog = document.querySelector("#pdf-redact-dialog");
    dialog.querySelector("form").dispatchEvent(new window.Event("submit", { cancelable: true }));
    dialog.querySelector("[data-export]").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(rotations, [90, 90, 90]);
    assert.deepEqual(masks, [[0, 0, 100, 25], [0, 0, 100, 25]]);
    assert.deepEqual(maskedPages, [1, 1]);
    assert.deepEqual(outputSizes, [[200, 100], [200, 100]]);
    assert.match(dialog.querySelector("[role=status]").textContent, /downloaded/);
    window.HTMLCanvasElement.prototype.toBlob = callback => callback(null);
    dialog.querySelector("[data-export]").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(downloads, 1);
    assert.match(dialog.querySelector("[role=status]").textContent, /Could not flatten page 1\. No file was downloaded\./);
    assert.equal(dialog.querySelector("[data-export]").disabled, false);
    const page = dialog.querySelector('[name="page"]');
    const nextMark = dialog.querySelector("[data-next-mark]");
    assert.equal(nextMark.disabled, true);
    page.value = "2";
    page.dispatchEvent(new window.Event("change"));
    await new Promise(resolve => setImmediate(resolve));
    nextMark.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(page.value, "1");
    assert.match(dialog.querySelector("[role=status]").textContent, /1 marked areas/);
    const summary = dialog.querySelector("#pdf-redact-summary");
    assert.equal(summary.textContent, "1 mark across 1 page.");
    const form = dialog.querySelector("form");
    form.elements.markPages.value = "1, 3";
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    assert.equal(summary.textContent, "1 mark across 1 page.");
    form.elements.markPages.value = "1-2";
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    assert.equal(summary.textContent, "3 marks across 2 pages.");
    window.HTMLCanvasElement.prototype.toBlob = callback => callback(new Blob(["fake PNG"]));
    const masksBeforeRangeExport = maskedPages.length;
    dialog.querySelector("[data-export]").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(maskedPages.slice(masksBeforeRangeExport), [1, 1, 2]);
    assert.equal(downloads, 2);
    dialog.querySelector("[data-undo]").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(summary.textContent, "2 marks across 2 pages.");
    page.value = "2";
    page.dispatchEvent(new window.Event("change"));
    await new Promise(resolve => setImmediate(resolve));
    dialog.querySelector("[data-undo]").click();
    await new Promise(resolve => setImmediate(resolve));
    form.elements.markPages.value = "";
    page.value = "2";
    page.dispatchEvent(new window.Event("change"));
    await new Promise(resolve => setImmediate(resolve));
    dialog.querySelector("form").dispatchEvent(new window.Event("submit", { cancelable: true }));
    assert.equal(summary.textContent, "2 marks across 2 pages.");
    dialog.querySelector("[data-undo]").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(summary.textContent, "1 mark across 1 page.");
    form.elements.markPages.value = "1-2";
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    dialog.querySelector("[data-clear-page]").click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(summary.textContent, "3 marks across 1 page.");
    assert.equal(dialog.querySelector("[data-clear-page]").disabled, true);
  } finally {
    window.close();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.Option;
  }
});
