import assert from "node:assert/strict";
import * as pdf from "pdf-lib";
import { resolveObjectURL } from "node:buffer";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { bindPdfOrganizer } from "../pdf-organize.js";
import { buildPdf, compressPdf, parsePages } from "../pdf-pages.js";
import { cropBoxFromMargins } from "../pdf-crop.js";
import { addPdfComments, readPdfComments } from "../pdf-comments.js";

const compressible = await pdf.PDFDocument.create();
const compressionPage = compressible.addPage([300, 400]);
compressionPage.drawText("Selectable text");
const commands = "q Q\n".repeat(2000);
const raw = compressible.context.stream(commands);
const rawRef = compressible.context.register(raw);
compressionPage.node.addContentStream(rawRef);
const compressionField = compressible.getForm().createTextField("Field");
compressionField.addToPage(compressionPage, { x: 50, y: 50, width: 100, height: 25 });
compressionField.setText("Preserved value");
const originalCompression = await compressible.save();
const smaller = await compressPdf(originalCompression, pdf);
assert.ok(smaller && smaller.length < originalCompression.length / 2);
const reopenedCompression = await pdf.PDFDocument.load(smaller);
const compressedStream = reopenedCompression.context.lookup(rawRef, pdf.PDFRawStream);
assert.equal(compressedStream.dict.get(pdf.PDFName.of("Filter")).toString(), "/FlateDecode");
assert.equal(new TextDecoder().decode(pdf.decodePDFRawStream(compressedStream).decode()), commands);
assert.equal(reopenedCompression.getForm().getTextField("Field").getText(), "Preserved value");
assert.equal(await compressPdf(smaller, pdf), null);
compressible.catalog.set(pdf.PDFName.of("Perms"), compressible.context.obj({}));
await assert.rejects(compressPdf(await compressible.save(), pdf), /unsigned PDF/);

const inkDocument = await pdf.PDFDocument.create();
inkDocument.addPage([200, 400]);
const inkPath = [[20, 30], [30, 55], [47, 32]];
addPdfComments(inkDocument, [
  { pageIndex: 0, kind: "ink", text: "Review", path: inkPath },
  { pageIndex: 0, kind: "stamp", stamp: "Approved", quad: [[20, 60], [20, 120], [40, 60], [40, 120]] },
], pdf);
const reopenedInk = await pdf.PDFDocument.load(await inkDocument.save());
const ink = reopenedInk.getPage(0).node.Annots().lookup(0, pdf.PDFDict);
assert.equal(ink.lookup(pdf.PDFName.of("Subtype")).asString(), "/Ink");
assert.equal(ink.lookup(pdf.PDFName.of("InkList")).toString(), "[ [ 20 30 30 55 47 32 ] ]");
assert.ok(ink.lookup(pdf.PDFName.of("AP"), pdf.PDFDict).lookup(pdf.PDFName.of("N"), pdf.PDFRawStream));
const stamp = reopenedInk.getPage(0).node.Annots().lookup(1, pdf.PDFDict);
assert.equal(stamp.lookup(pdf.PDFName.of("Subtype")).asString(), "/Stamp");
assert.equal(stamp.lookup(pdf.PDFName.of("Name")).asString(), "/Approved");
assert.equal(stamp.lookup(pdf.PDFName.of("Rect")).toString(), "[ 20 60 40 120 ]");
assert.ok(stamp.lookup(pdf.PDFName.of("AP"), pdf.PDFDict).lookup(pdf.PDFName.of("N"), pdf.PDFRawStream));
stamp.set(pdf.PDFName.of("F"), pdf.PDFNumber.of(512));
const editable = readPdfComments(reopenedInk, pdf);
assert.equal(editable.length, 1);
assert.equal(editable[0].text, "Review");
editable[0].text = "Updated: résumé";
const originalAppearance = ink.lookup(pdf.PDFName.of("AP"), pdf.PDFDict).get(pdf.PDFName.of("N"));
addPdfComments(reopenedInk, editable, pdf);
assert.equal(ink.lookup(pdf.PDFName.of("Contents"), pdf.PDFHexString).decodeText(), "Updated: résumé");
assert.equal(ink.lookup(pdf.PDFName.of("AP"), pdf.PDFDict).get(pdf.PDFName.of("N")), originalAppearance);
assert.equal(reopenedInk.getPage(0).node.Annots().size(), 2);
const pageWithReplies = reopenedInk.getPage(0);
const inkReference = pageWithReplies.node.Annots().get(0);
const popup = reopenedInk.context.register(reopenedInk.context.obj({ Subtype: "Popup", Parent: inkReference, Rect: [50, 50, 100, 120] }));
pageWithReplies.node.addAnnot(popup);
const threaded = reopenedInk.context.register(reopenedInk.context.obj({ Subtype: "Text", Contents: pdf.PDFHexString.fromText("Parent") }));
pageWithReplies.node.addAnnot(threaded);
const reply = reopenedInk.context.register(reopenedInk.context.obj({ Subtype: "Text", IRT: threaded }));
pageWithReplies.node.addAnnot(reply);
const currentComments = readPdfComments(reopenedInk, pdf);
assert.deepEqual(currentComments.map((comment) => comment.original.removable), [true, false, false]);
assert.deepEqual(currentComments.map((comment) => comment.original.movable), [true, false, false]);
assert.throws(() => addPdfComments(reopenedInk, [{ ...currentComments[0], center: [0, 0] }], pdf), /inside the page/);
addPdfComments(reopenedInk, [{ ...currentComments[0], center: [63.5, 82.5] }], pdf);
assert.equal(ink.lookup(pdf.PDFName.of("Rect")).toString(), "[ 48 68 79 97 ]");
assert.equal(ink.lookup(pdf.PDFName.of("InkList")).toString(), "[ [ 50 70 60 95 77 72 ] ]");
assert.equal(reopenedInk.context.lookup(popup).lookup(pdf.PDFName.of("Rect")).toString(), "[ 80 90 130 160 ]");
assert.equal(ink.lookup(pdf.PDFName.of("AP"), pdf.PDFDict).get(pdf.PDFName.of("N")), originalAppearance);
assert.throws(() => addPdfComments(reopenedInk, [{ ...currentComments[1], center: [50, 50] }], pdf), /threaded/);
assert.throws(() => addPdfComments(reopenedInk, [{ ...currentComments[1], removed: true }], pdf), /threaded/);
addPdfComments(reopenedInk, [{ ...currentComments[0], removed: true }], pdf);
assert.deepEqual(Array.from({ length: pageWithReplies.node.Annots().size() }, (_, index) => pageWithReplies.node.Annots().get(index)),
  [pageWithReplies.node.Annots().get(0), threaded, reply]);
assert.equal(pageWithReplies.node.Annots().lookup(0), stamp);

const highlightDocument = await pdf.PDFDocument.create();
const highlightPage = highlightDocument.addPage([200, 400]);
addPdfComments(highlightDocument, [{
  pageIndex: 0, kind: "highlight", text: "", quad: [[20, 40], [50, 40], [20, 30], [50, 30]],
}], pdf);
addPdfComments(highlightDocument, [{ ...readPdfComments(highlightDocument, pdf)[0], center: [85, 115] }], pdf);
const highlight = highlightPage.node.Annots().lookup(0, pdf.PDFDict);
assert.equal(highlight.lookup(pdf.PDFName.of("QuadPoints")).toString(), "[ 70 120 100 120 70 110 100 110 ]");

const margins = { left: 10, top: 20, right: 30, bottom: 25 };
assert.deepEqual(cropBoxFromMargins({
  width: 400, height: 600, convertToPdfPoint: (x, y) => [10 + x, 630 - y],
}, margins), [50, 180, 240, 330]);
assert.deepEqual(cropBoxFromMargins({
  width: 600, height: 400, convertToPdfPoint: (x, y) => [10 + y, 30 + x],
}, margins), [90, 90, 220, 360]);

assert.deepEqual(parsePages("3, 1-2", 3), [2, 0, 1]);
assert.deepEqual(parsePages("", 2), [0, 1]);
assert.throws(() => parsePages("1,1", 2), /only once/);
assert.throws(() => parsePages("2-3", 2), /between/);
const first = await pdf.PDFDocument.create();
first.addPage([200, 400]);
first.addPage([300, 600]).setRotation(pdf.degrees(90));
const second = await pdf.PDFDocument.create();
second.addPage([500, 700]);
const output = await pdf.PDFDocument.load(await buildPdf([
  { document: first, selection: "2,1", rotation: 90 },
  { document: second, selection: "", rotation: 0 },
], pdf));
assert.deepEqual(output.getPages().map((page) => [page.getWidth(), page.getRotation().angle]), [[300, 180], [200, 90], [500, 0]]);
assert.equal(first.getPages()[1].getRotation().angle, 90);
const arranged = await pdf.PDFDocument.load(await buildPdf([{
  document: first, selection: "", rotation: 0,
  plan: [{ index: 1, rotation: 90 }, { index: 0, rotation: 270 }, { index: 1, rotation: 0 }],
}], pdf));
assert.deepEqual(arranged.getPages().map((page) => [page.getWidth(), page.getRotation().angle]), [[300, 180], [200, 270], [300, 90]]);
const form = second.getForm();
form.createTextField("name");
await assert.rejects(buildPdf([{ document: second, selection: "", rotation: 0 }], pdf), /interactive or signed/);
const widgetSource = await pdf.PDFDocument.create();
const formPage = widgetSource.addPage([300, 600]);
widgetSource.addPage([400, 700]);
const field = widgetSource.getForm().createTextField("Approval");
field.enableRequired();
field.addToPage(formPage, { x: 20, y: 20, width: 200, height: 30 });
field.setText("Operations");
const file = new Blob([await widgetSource.save()]);
const reordered = await pdf.PDFDocument.load(await buildPdf([{
  document: widgetSource, file, selection: "", rotation: 0, plan: [{ index: 1, rotation: 90 }, { index: 0, rotation: 0 }],
}], pdf));
assert.deepEqual(reordered.getPages().map((page) => [page.getWidth(), page.getRotation().angle]), [[400, 90], [300, 0]]);
assert.equal(reordered.getForm().getTextField("Approval").getText(), "Operations");
const insertedIntoForm = await pdf.PDFDocument.load(await buildPdf([{
  document: widgetSource, file, selection: "", rotation: 0,
  plan: [{ index: 1, rotation: 0 }, { index: null, rotation: 90 }, { index: 0, rotation: 0 }],
}], pdf));
assert.deepEqual(insertedIntoForm.getPages().map((page) => [page.getWidth(), page.getRotation().angle]), [[400, 0], [300, 90], [300, 0]]);
assert.equal(insertedIntoForm.getForm().getTextField("Approval").getText(), "Operations");
await assert.rejects(buildPdf([{
  document: first, selection: "", plan: Array.from({ length: 201 }, () => ({ index: null, rotation: 0 })),
}], pdf), /1 and 200 valid output pages/);
await assert.rejects(buildPdf([{ document: widgetSource, file, selection: "1", rotation: 0 }], pdf), /each original page exactly once/);
console.log("PDF page selection, order, relative rotation, and form protection passed.");

const organizer = new JSDOM(await readFile(new URL("../pdf.html", import.meta.url), "utf8"), {
  url: "https://example.test/pdf",
  pretendToBeVisual: true,
});
try {
  const { window } = organizer;
  const { document } = window;
  Object.assign(globalThis, { window, document, Option: window.Option, ResizeObserver: class { observe() {} } });
  globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
  window.PDFLib = pdf;
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  let extract;
  window.HTMLAnchorElement.prototype.click = function () {
    extract = { name: this.download, blob: resolveObjectURL(this.href) };
  };
  bindPdfOrganizer([{ document: first, file: { name: "Source.pdf" }, selection: "", rotation: 0 }], () => {}, () => ({ index: 0 }));
  const openOrganizer = document.querySelector("#pdf-organize");
  openOrganizer.disabled = false;
  openOrganizer.click();
  const arrangement = document.querySelector("#pdf-organize-dialog");
  const pageOrder = () => [...arrangement.querySelectorAll("li > span")].map((label) => Number(label.textContent.match(/Source (\d+)/)[1]));
  assert.deepEqual(pageOrder(), [1, 2]);
  const selectAll = arrangement.querySelector("[data-select-all]");
  selectAll.click();
  assert.equal(arrangement.querySelector("[data-selection]").textContent, "Selected for extract (2): 1, 2");
  arrangement.querySelector("li:first-child input").click();
  assert.equal(selectAll.indeterminate, true);
  selectAll.click();
  assert.equal(selectAll.checked, true);
  selectAll.click();
  assert.equal(arrangement.querySelector("[data-extract]").disabled, true);
  arrangement.querySelector('button[aria-label="Up, output page 2"]').click();
  assert.deepEqual(pageOrder(), [2, 1]);
  const splitInput = arrangement.querySelector("[data-split-size]");
  assert.equal(splitInput.dispatchEvent(new window.KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true })), true);
  assert.deepEqual(pageOrder(), [2, 1]);
  arrangement.querySelector("[data-undo]").click();
  assert.deepEqual(pageOrder(), [1, 2]);
  arrangement.querySelector("[data-redo]").dispatchEvent(new window.KeyboardEvent("keydown", { key: "y", ctrlKey: true, bubbles: true }));
  assert.deepEqual(pageOrder(), [2, 1]);
  arrangement.querySelector('li:first-child button[aria-label^="Rotate"]').click();
  arrangement.querySelector("li:first-child input").click();
  assert.equal(arrangement.querySelector("[data-selection]").textContent, "Selected for extract (1): 1");
  document.querySelector("#pdf-organize-dialog [data-extract]").click();
  const status = document.querySelector("#pdf-organize-dialog [role=status]");
  for (let attempt = 0; !extract && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.ok(extract, status.textContent);
  assert.equal(extract.name, "Source-extract.pdf");
  const extracted = await pdf.PDFDocument.load(await extract.blob.arrayBuffer());
  assert.deepEqual(extracted.getPages().map(page => page.getWidth()), [300]);
  assert.equal(extracted.getPage(0).getRotation().angle, (first.getPage(1).getRotation().angle + 90) % 360);
  const zipContext = { Uint8Array, Uint16Array, Uint32Array, Int32Array, TextEncoder, TextDecoder };
  vm.runInNewContext(await readFile(new URL("../assets/vendor/fflate.min.js", import.meta.url), "utf8"), zipContext);
  window.fflate = zipContext.fflate;
  extract = undefined;
  arrangement.querySelector("[data-split]").click();
  for (let attempt = 0; !extract && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.ok(extract, status.textContent);
  assert.equal(extract.name, "Source-split.zip");
  const split = window.fflate.unzipSync(new Uint8Array(await extract.blob.arrayBuffer()));
  assert.deepEqual(Object.keys(split), ["part-001.pdf", "part-002.pdf"]);
  const splitPages = await Promise.all(Object.values(split).map((bytes) => pdf.PDFDocument.load(bytes)));
  assert.deepEqual(splitPages.map((part) => part.getPages().map((page) => page.getWidth())), [[300], [200]]);
  assert.equal(splitPages[0].getPage(0).getRotation().angle, extracted.getPage(0).getRotation().angle);
  arrangement.querySelector('button[aria-label="Insert blank after, output page 1"]').click();
  assert.match(arrangement.querySelector("li:nth-child(2) > span").textContent, /Blank page/);
  arrangement.querySelector("li:nth-child(2) input").click();
  extract = undefined;
  arrangement.querySelector("[data-extract]").click();
  for (let attempt = 0; !extract && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.ok(extract, status.textContent);
  const withBlank = await pdf.PDFDocument.load(await extract.blob.arrayBuffer());
  assert.deepEqual(withBlank.getPages().map(page => page.getWidth()), [300, 200]);

  window.localStorage.setItem("adigun-pdf-navigation-width", "400");
  await import("../pdf-workspace.js");
  const input = document.querySelector("#pdf-files");
  const sourceBytes = await first.save();
  Object.defineProperty(input, "files", { configurable: true, value: [new File([sourceBytes], "Source.pdf", { type: "application/pdf" })] });
  input.dispatchEvent(new window.Event("change"));
  const exportButton = document.querySelector("#pdf-export");
  for (let attempt = 0; exportButton.disabled && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(exportButton.disabled, false, document.querySelector("#pdf-status").textContent);
  document.querySelector("#pdf-output-name").value = "Quarterly: review.PDF";
  extract = undefined;
  const range = document.querySelector("#pdf-source-list input");
  range.value = "3";
  range.dispatchEvent(new window.Event("input"));
  exportButton.click();
  assert.equal(extract, undefined);
  assert.equal(document.activeElement, range);
  assert.equal(range.getAttribute("aria-invalid"), "true");
  const rangeError = document.getElementById(range.getAttribute("aria-describedby"));
  assert.equal(rangeError.hidden, false);
  assert.match(rangeError.textContent, /Choose pages between 1 and 2/);
  assert.match(document.querySelector("#pdf-status").textContent, /Source\.pdf: Choose pages between 1 and 2/);
  assert.equal(document.querySelector("#pdf-output-name").value, "Quarterly: review.PDF");
  range.value = "4";
  range.dispatchEvent(new window.Event("input"));
  assert.equal(range.getAttribute("aria-invalid"), "true");
  range.value = "";
  range.dispatchEvent(new window.Event("input"));
  assert.equal(range.hasAttribute("aria-invalid"), false);
  assert.equal(rangeError.hidden, true);
  assert.match(document.querySelector("#pdf-status").textContent, /Page range corrected for Source\.pdf/);
  exportButton.click();
  assert.equal(document.querySelector("#pdf-status").textContent, "Preparing Quarterly- review.pdf…");
  assert.equal(document.querySelector("#pdf-output-name").disabled, true);
  for (let attempt = 0; !extract && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.ok(extract, document.querySelector("#pdf-status").textContent);
  assert.equal(extract.name, "Quarterly- review.pdf");
  assert.equal(document.querySelector("#pdf-status").textContent, "Download started for Quarterly- review.pdf");
  assert.equal(document.querySelector("#pdf-output-name").disabled, false);
  const namedPdf = await pdf.PDFDocument.load(await extract.blob.arrayBuffer());
  assert.deepEqual(namedPdf.getPages().map(page => page.getWidth()), [200, 300]);
  document.querySelector("#pdf-output-name").value = "COM¹.notes.pdf";
  extract = undefined;
  exportButton.click();
  for (let attempt = 0; !extract && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(extract?.name, "_COM¹.notes.pdf");
  window.HTMLElement.prototype.scrollTo = () => {};
  window.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {}, fillText() {} });
  globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
  let pageTwoSearchGate;
  let firstPageTextFails = false;
  window.pdfjsLib = {
    GlobalWorkerOptions: {},
    getDocument: () => ({
      destroy: async () => {},
      promise: Promise.resolve({
        numPages: namedPdf.getPageCount(),
        getOutline: async () => [],
        getPage: async (page) => ({
          rotate: 0,
          getViewport: ({ scale }) => ({ width: 200 * scale, height: 300 * scale, scale,
            convertToPdfPoint: (x, y) => [x / scale, 300 - y / scale] }),
          render: () => ({ promise: Promise.resolve(), cancel() {} }),
          cleanup() {},
          streamTextContent: () => page,
          getTextContent: async () => {
            if (page === 1 && firstPageTextFails) throw new Error("Unreadable text layer");
            if (page === 2) await pageTwoSearchGate;
            return { items: [
              { str: page === 1 ? "Quarterly" : "quarterly" },
              { str: page === 1 ? "report 1, next quarterly report" : "reporting 2" },
            ] };
          },
        }),
      }),
    }),
    renderTextLayer: ({ textContentSource, container }) => {
      container.textContent = "Rendered page " + textContentSource;
      return { promise: Promise.resolve(), cancel() {} };
    },
  };
  document.querySelector("#pdf-reader-layout").value = "single";
  document.querySelector("#pdf-navigation-toggle").click();
  const navigationWidth = document.querySelector("#pdf-navigation-width");
  assert.equal(navigationWidth.value, "400");
  assert.equal(document.querySelector(".pdf-layout").style.getPropertyValue("--pdf-navigation-width"), "400px");
  navigationWidth.value = "420";
  navigationWidth.dispatchEvent(new window.Event("input"));
  navigationWidth.dispatchEvent(new window.Event("change"));
  assert.equal(window.localStorage.getItem("adigun-pdf-navigation-width"), "420");
  assert.equal(document.querySelector(".pdf-layout").style.getPropertyValue("--pdf-navigation-width"), "420px");
  const pageNumber = document.querySelector("#pdf-reader-jump").elements.page;
  for (let attempt = 0; pageNumber.value !== "1" && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(pageNumber.value, "1");
  const readerJumpForm = document.querySelector("#pdf-reader-jump");
  for (const invalid of ["", "1.5", "3"]) {
    pageNumber.value = invalid;
    readerJumpForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
    assert.equal(document.activeElement, pageNumber);
    assert.equal(document.querySelector("#pdf-thumbnails [aria-current=page]").textContent, "Page 1");
  }
  pageNumber.value = "1";
  const firstPageButton = document.querySelector("#pdf-first-page");
  const lastPageButton = document.querySelector("#pdf-last-page");
  assert.equal(firstPageButton.disabled, true);
  const thumbnailList = document.querySelector("#pdf-thumbnails");
  Object.defineProperty(thumbnailList, "clientHeight", { value: 100, configurable: true });
  thumbnailList.getBoundingClientRect = () => ({ top: 10 });
  thumbnailList.children[1].getBoundingClientRect = () => ({ top: 120, bottom: 180 });
  lastPageButton.click();
  assert.equal(pageNumber.value, "2");
  assert.equal(thumbnailList.scrollTop, 70);
  assert.equal(lastPageButton.disabled, true);
  firstPageButton.click();
  assert.equal(pageNumber.value, "1");
  assert.equal(firstPageButton.disabled, true);
  const readerScroll = document.querySelector("#pdf-reader-scroll");
  readerScroll.focus();
  for (const [key, modifiers, expected] of [["End", { ctrlKey: true }, "2"], ["Home", { metaKey: true }, "1"]]) {
    const event = new window.KeyboardEvent("keydown", { key, ...modifiers, bubbles: true, cancelable: true });
    assert.equal(readerScroll.dispatchEvent(event), false);
    assert.equal(pageNumber.value, expected);
    assert.equal(document.querySelector("#pdf-thumbnails [aria-current=page]").textContent, "Page " + expected);
    assert.equal(document.activeElement, readerScroll);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(readerScroll.querySelector(".pdf-reader-text")?.textContent, "Rendered page " + expected);
  }
  const searchForm = document.querySelector("#pdf-search");
  searchForm.elements.query.value = "Quarterly   report";
  searchForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  const nextMatch = document.querySelector("#pdf-search-next");
  const previousMatch = document.querySelector("#pdf-search-prev");
  assert.deepEqual([...document.querySelectorAll("#pdf-search-results mark")].map(mark => mark.textContent),
    ["Quarterly report", "quarterly report"]);
  const moreMatches = document.querySelector("#pdf-search-results details");
  assert.equal(moreMatches.querySelector("summary").textContent, "Show 1 more match");
  assert.match(moreMatches.querySelector("li").textContent, /quarterly report/i);
  assert.match(document.querySelector("#pdf-search-results li:first-child").textContent, /Page 1 · 2 matches/);
  assert.equal(document.querySelector("#pdf-navigation-status").textContent, "3 matches on 2 pages.");
  assert.equal(nextMatch.disabled, false);
  let scrolledToSearchResult = false;
  document.querySelector('#pdf-search-results > li[data-index="1"]').scrollIntoView = options => {
    assert.equal(options.block, "nearest");
    scrolledToSearchResult = true;
  };
  nextMatch.click();
  assert.equal(scrolledToSearchResult, true);
  assert.equal(pageNumber.value, "2");
  assert.match(document.querySelector("#pdf-search-results [aria-current=page]").textContent, /^Page 2/);
  nextMatch.click();
  assert.equal(pageNumber.value, "1");
  previousMatch.click();
  assert.equal(pageNumber.value, "2");
  searchForm.elements.matchCase.checked = true;
  searchForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.querySelectorAll("#pdf-search-results > li").length, 1);
  nextMatch.click();
  assert.equal(pageNumber.value, "1");
  searchForm.elements.matchCase.checked = false;
  searchForm.elements.wholeWords.checked = true;
  searchForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([...document.querySelectorAll("#pdf-search-results mark")].map(mark => mark.textContent), ["Quarterly report"]);
  searchForm.elements.query.value = "report .";
  searchForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.querySelector("#pdf-search-results li"), null);
  let finishPageTwo;
  pageTwoSearchGate = new Promise(resolve => { finishPageTwo = resolve; });
  searchForm.elements.query.value = "Quarterly";
  searchForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  const stopSearch = document.querySelector("#pdf-search-stop");
  assert.equal(stopSearch.hidden, false);
  stopSearch.click();
  finishPageTwo();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(stopSearch.hidden, true);
  assert.equal(document.querySelectorAll("#pdf-search-results > li").length, 1);
  assert.equal(document.querySelector("#pdf-navigation-status").textContent, "Search stopped. 2 matches on 1 page.");
  assert.equal(nextMatch.disabled, false);
  firstPageTextFails = true;
  searchForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.querySelector("#pdf-navigation-status").textContent, "1 match on 1 page. Could not search 1 page.");
  assert.match(document.querySelector("#pdf-search-results li").textContent, /^Page 2/);
  firstPageTextFails = false;
  searchForm.elements.pages.value = "1";
  searchForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.querySelector("#pdf-navigation-status").textContent, "2 matches on 1 page.");
  assert.match(document.querySelector("#pdf-search-results li").textContent, /^Page 1/);
  searchForm.elements.pages.value = "3";
  searchForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  assert.equal(document.activeElement, searchForm.elements.pages);
  assert.match(document.querySelector("#pdf-navigation-status").textContent, /Choose pages between 1 and 2/);
  lastPageButton.click();
  document.querySelector("#pdf-navigation-close").click();
  document.querySelector("#pdf-navigation-toggle").click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(pageNumber.value, "2");
  assert.equal(document.querySelector("#pdf-thumbnails [aria-current=page]").textContent, "Page 2");
  document.querySelector("#pdf-navigation-close").click();
  Object.defineProperty(input, "files", { value: [new File([sourceBytes], "Second source.pdf", { type: "application/pdf" })] });
  input.dispatchEvent(new window.Event("change"));
  const sourcesList = document.querySelector("#pdf-source-list");
  for (let attempt = 0; sourcesList.children.length < 2 && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  sourcesList.children[1].querySelector("button").click();
  document.querySelector("#pdf-navigation-toggle").click();
  await new Promise(resolve => setImmediate(resolve));
  const navigationSource = document.querySelector("#pdf-navigation-source");
  assert.equal(navigationSource.selectedOptions[0].textContent, "Second source.pdf");
  assert.equal(pageNumber.value, "1");
  assert.match(document.querySelector("#pdf-preview").title, /Second source\.pdf/);
  lastPageButton.click();
  document.querySelector("#pdf-compress-open").click();
  const compressionDialog = document.querySelector("#pdf-compress-dialog");
  compressionDialog.close = () => { compressionDialog.open = false; };
  assert.equal(compressionDialog.querySelector('select[name="source"]').selectedOptions[0].textContent, "Second source.pdf");
  compressionDialog.querySelector("[data-close]").click();
  openOrganizer.click();
  arrangement.close = () => { arrangement.open = false; };
  arrangement.querySelector("[data-apply]").click();
  assert.match(document.querySelector("#pdf-status").textContent, /Page arrangement applied/);
  assert.equal(document.querySelector("#pdf-navigation").hidden, false);
  assert.equal(pageNumber.value, "2");
  document.querySelector("#pdf-reset-pages").click();
  assert.equal(pageNumber.value, "2");
  assert.equal(document.querySelector("#pdf-navigation").hidden, false);
  [...sourcesList.children[1].querySelectorAll("button")].find(button => button.textContent === "Up").click();
  assert.equal(document.querySelector("#pdf-navigation").hidden, false);
  assert.equal(navigationSource.selectedIndex, 0);
  assert.equal(navigationSource.selectedOptions[0].textContent, "Second source.pdf");
  assert.equal(pageNumber.value, "2");
  sourcesList.children[1].querySelector("button:last-child").click();
  assert.equal(document.querySelector("#pdf-navigation").hidden, false);
  assert.equal(navigationSource.options.length, 1);
  assert.equal(pageNumber.value, "2");
  const pdfPreview = document.querySelector("#pdf-preview");
  assert.match(pdfPreview.title, /Second source\.pdf/);
  assert.match(pdfPreview.getAttribute("src"), /#page=2$/);
  Object.defineProperty(input, "files", { value: [new File([sourceBytes], "Third source.pdf", { type: "application/pdf" })] });
  input.dispatchEvent(new window.Event("change"));
  for (let attempt = 0; navigationSource.options.length < 2 && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(navigationSource.options[1].textContent, "Third source.pdf");
  assert.equal(navigationSource.selectedOptions[0].textContent, "Second source.pdf");
  assert.equal(pageNumber.value, "2");
  assert.equal(document.querySelector("#pdf-reader").hidden, false);
  exportButton.click();
  for (let attempt = 0; exportButton.disabled && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.match(document.querySelector("#pdf-status").textContent, /Download started/);
  assert.equal(document.querySelector("#pdf-navigation").hidden, false);
  assert.equal(pageNumber.value, "2");
  assert.equal(navigationSource.selectedOptions[0].textContent, "Second source.pdf");
  sourcesList.children[1].querySelector("button:last-child").click();
  sourcesList.children[0].querySelector("button:last-child").click();
  assert.equal(pdfPreview.hidden, true);
  assert.equal(pdfPreview.hasAttribute("src"), false);
  Object.defineProperty(input, "files", {
    value: [new File([await file.arrayBuffer()], "Approval form.pdf", { type: "application/pdf" })],
  });
  input.dispatchEvent(new window.Event("change"));
  const openForm = document.querySelector("#pdf-form-open");
  for (let attempt = 0; openForm.disabled && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  document.querySelector("#pdf-navigation-toggle").click();
  for (let attempt = 0; document.querySelector("#pdf-reader").hidden && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(document.querySelector("#pdf-reader").hidden, false);
  openForm.click();
  const fillDialog = document.querySelector("#pdf-form-dialog");
  const approval = fillDialog.querySelector("[data-fields] input");
  assert.equal(approval.value, "Operations");
  assert.equal(approval.required, true);
  extract = undefined;
  approval.value = "";
  approval.dispatchEvent(new window.Event("input", { bubbles: true }));
  fillDialog.querySelector("form").dispatchEvent(new window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(extract, undefined);
  approval.value = "Approved by QA";
  approval.dispatchEvent(new window.Event("input", { bubbles: true }));
  extract = undefined;
  fillDialog.querySelector("form").dispatchEvent(new window.Event("submit", { cancelable: true }));
  for (let attempt = 0; !extract && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(extract?.name, "Approval form-filled.pdf");
  assert.equal(document.querySelector("#pdf-reader").hidden, true);
  assert.equal(pdfPreview.hidden, false);
  assert.match(pdfPreview.title, /Approval form-filled\.pdf/);
  const reopenedForm = await pdf.PDFDocument.load(await extract.blob.arrayBuffer());
  assert.equal(reopenedForm.getForm().getTextField("Approval").getText(), "Approved by QA");
  assert.equal(widgetSource.getForm().getTextField("Approval").getText(), "Operations");
  const saveFilledForm = fillDialog.querySelector('[type="submit"]');
  approval.value = "Draft";
  approval.dispatchEvent(new window.Event("input"));
  assert.equal(saveFilledForm.disabled, false);
  approval.value = "Approved by QA";
  approval.dispatchEvent(new window.Event("input"));
  assert.equal(saveFilledForm.disabled, true);
  fillDialog.open = false;
  document.querySelector("#pdf-navigation-toggle").click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.querySelector("#pdf-reader").hidden, false);
  document.querySelector("#pdf-text-open").click();
  const textForm = document.querySelector("#pdf-text-dialog form");
  await new Promise(resolve => setImmediate(resolve));
  textForm.elements.text.value = "New text";
  extract = undefined;
  textForm.dispatchEvent(new window.Event("submit", { cancelable: true }));
  for (let attempt = 0; !extract && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(extract?.name, "Approval form-with-text.pdf", textForm.querySelector("[role=status]").textContent);
  assert.equal(document.querySelector("#pdf-reader").hidden, true);
  assert.equal(pdfPreview.hidden, false);
  assert.match(pdfPreview.title, /Approval form-with-text\.pdf/);
  const addPreviewButton = document.querySelector("#pdf-add-preview");
  assert.equal(addPreviewButton.hidden, false);
  addPreviewButton.click();
  for (let attempt = 0; !addPreviewButton.hidden && attempt < 40; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(addPreviewButton.hidden, true);
  assert.match(sourcesList.children[1].textContent, /Approval form-with-text\.pdf/);
  document.querySelector("#pdf-navigation-toggle").click();
  assert.equal(navigationSource.selectedOptions[0].textContent, "Approval form-with-text.pdf");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.querySelector("#pdf-reader").hidden, false);
} finally {
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.Option;
  delete globalThis.ResizeObserver;
  delete globalThis.cancelAnimationFrame;
  delete globalThis.IntersectionObserver;
  organizer.window.close();
}
console.log("PDF organizer preserved page order and rotation in extract and split downloads.");
