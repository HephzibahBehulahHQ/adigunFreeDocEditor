import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { bindPdfOcr } from "../pdf-ocr.js";

test("OCR keeps completed pages when a later page cannot render", async () => {
  const html = await readFile(new URL("../pdf.html", import.meta.url), "utf8");
  const { window } = new JSDOM(html, { url: "https://example.test/pdf.html#pdf-ocr-menu" });
  const { document } = window;
  const globals = { window, document, Option: window.Option };
  const savedGlobals = Object.fromEntries(Object.keys(globals).map(key => [key, globalThis[key]]));
  Object.assign(globalThis, globals);
  try {
    window.HTMLCanvasElement.prototype.getContext = () => ({});
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    let terminated = false;
    let destroyed = false;
    let renderedRotation;
    window.Tesseract = { createWorker: async () => ({
      recognize: async () => ({ data: { text: "First page text" } }),
      terminate: async () => { terminated = true; },
    }) };
    window.pdfjsLib = { GlobalWorkerOptions: {}, getDocument: () => ({
      destroy: async () => { destroyed = true; },
      promise: Promise.resolve({ getPage: async (page) => {
        if (page === 2) throw new Error("Unreadable page");
        return { rotate: 90, getViewport: ({ rotation }) => { renderedRotation = rotation; return { width: 20, height: 20 }; },
          render: () => ({ promise: Promise.resolve() }), cleanup() {} };
      } }),
    }) };
    const scan = {
      file: { name: "scan.pdf", arrayBuffer: async () => new ArrayBuffer(0) },
      document: { getPageCount: () => 2 }, selection: "1-2", rotation: 180,
    };
    bindPdfOcr([scan, { ...scan, file: { ...scan.file, name: "second.pdf" } }], () => ({ index: 0, page: 1 }));
    assert.equal(document.querySelector("#pdf-ocr-menu").open, true);
    const launcher = document.querySelector("#pdf-ocr");
    launcher.disabled = false;
    launcher.click();
    const dialog = document.querySelector("#pdf-ocr-dialog");
    const form = dialog.querySelector("form");
    const currentPage = dialog.querySelector("[data-current-page]");
    const outputPages = dialog.querySelector("[data-output-pages]");
    currentPage.click();
    assert.equal(form.elements.pages.value, "1");
    outputPages.click();
    assert.equal(form.elements.pages.value, "1-2");
    assert.equal(form.elements.rotation.value, "180");
    form.elements.rotation.value = "90";
    form.querySelector('[type="submit"]').focus();
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(dialog.querySelector("textarea").value, "First page text");
    assert.equal(document.activeElement, form.elements.result);
    assert.match(dialog.querySelector('[role="status"]').textContent, /page 2.*Text from earlier pages/);
    assert.equal(dialog.querySelector("[data-download]").disabled, false);
    let downloadName;
    window.HTMLAnchorElement.prototype.click = function () { downloadName = this.download; };
    dialog.querySelector("[data-download]").click();
    assert.equal(downloadName, "scan-recognized.txt");
    assert.ok(terminated && destroyed);
    assert.equal(renderedRotation, 180);
    assert.equal(scan.rotation, 180);
    scan.plan = [{ index: 0, rotation: 180 }, { index: null, rotation: 0 }, { index: 0, rotation: 90 }];
    launcher.click();
    const arrangedRotations = [];
    let segmentationMode;
    window.Tesseract.createWorker = async () => ({
      setParameters: async ({ tessedit_pageseg_mode }) => { segmentationMode = tessedit_pageseg_mode; },
      recognize: async () => {
        assert.equal(segmentationMode, "3");
        arrangedRotations.push(renderedRotation);
        return { data: { text: "Arranged page" } };
      },
      terminate: async () => {},
    });
    form.elements.arranged.checked = true;
    form.elements.layout.value = "3";
    form.elements.pageLabels.checked = true;
    form.elements.arranged.dispatchEvent(new window.Event("change"));
    assert.equal(form.elements.pages.disabled, true);
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(arrangedRotations, [90, 0]);
    assert.equal(form.elements.result.value, "Source page 1\nArranged page\n\nSource page 1\nArranged page");
    form.elements.arranged.checked = false;
    form.elements.arranged.dispatchEvent(new window.Event("change"));
    form.elements.result.value = "Corrected first page text";
    form.elements.pages.value = "2";
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(form.elements.result.value, "Corrected first page text");
    assert.match(dialog.querySelector('[role="status"]').textContent, /page 2/);
    form.elements.source.value = "1";
    form.elements.source.dispatchEvent(new window.Event("change"));
    assert.equal(currentPage.disabled, true);
    assert.equal(form.elements.result.value, "");
    assert.equal(dialog.querySelector("[data-download]").disabled, true);
    let finishLoading;
    let recognitionStarted = false;
    form.elements.pages.value = "1";
    window.Tesseract.createWorker = () => new Promise(resolve => { finishLoading = resolve; });
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    await new Promise(resolve => setImmediate(resolve));
    const stop = dialog.querySelector("[data-stop]");
    assert.equal(stop.hidden, false);
    assert.equal(stop.textContent, "Cancel recognition");
    stop.click();
    finishLoading({ recognize: async () => { recognitionStarted = true; }, terminate: async () => {} });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(recognitionStarted, false);
    assert.equal(stop.hidden, true);
    assert.match(dialog.querySelector('[role="status"]').textContent, /cancelled before the first page/);
  } finally {
    window.close();
    for (const [key, value] of Object.entries(savedGlobals)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});
