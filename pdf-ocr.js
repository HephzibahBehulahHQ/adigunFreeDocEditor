import { parsePages, sourcePages } from "./pdf-pages.js";
import { openPdfRaster, renderPdfPage } from "./pdf-render.js";

export function bindPdfOcr(sources, currentSourcePreview) {
  const menu = document.querySelector("#pdf-ocr-menu");
  function openLinkedMenu() {
    if (window.location.hash === "#pdf-ocr-menu") menu.open = true;
  }
  openLinkedMenu();
  window.addEventListener("hashchange", openLinkedMenu);
  const dialog = document.querySelector("#pdf-ocr-dialog");
  const form = dialog.querySelector("form");
  const { source, pages, rotation, arranged, layout, result, pageLabels } = form.elements;
  const run = dialog.querySelector("[type=submit]");
  const close = dialog.querySelector("[data-close]");
  const stop = dialog.querySelector("[data-stop]");
  const progress = dialog.querySelector("[role=status]");
  const download = dialog.querySelector("[data-download]");
  const copy = dialog.querySelector("[data-copy]");
  const currentPage = dialog.querySelector("[data-current-page]");
  const outputPages = dialog.querySelector("[data-output-pages]");
  function updatePageActions() {
    const preview = currentSourcePreview();
    arranged.disabled = run.disabled || !sources[source.selectedIndex]?.plan;
    pages.disabled = run.disabled || arranged.checked;
    currentPage.disabled = pages.disabled || preview.index !== source.selectedIndex || !preview.page;
    outputPages.disabled = pages.disabled || !sources[source.selectedIndex]?.selection?.trim();
  }
  arranged.addEventListener("change", updatePageActions);
  currentPage.addEventListener("click", () => { pages.value = currentSourcePreview().page; });
  outputPages.addEventListener("click", () => { pages.value = sources[source.selectedIndex].selection; });
  function updateResultActions() {
    download.disabled = run.disabled || !result.value.trim();
    copy.disabled = download.disabled;
  }
  let stopRequested = false;
  stop.addEventListener("click", () => {
    stopRequested = true;
    stop.disabled = true;
    progress.textContent = "Stopping recognition…";
  });
  document.querySelector("#pdf-ocr").addEventListener("click", () => {
    const preview = currentSourcePreview();
    source.replaceChildren(...sources.map((item, index) => new Option(item.file.name, index)));
    source.selectedIndex = preview.index;
    arranged.checked = false;
    pages.value = sources[preview.index].selection || preview.page || "";
    updatePageActions();
    rotation.value = sources[preview.index].rotation || 0;
    result.value = "";
    updateResultActions();
    progress.textContent = "";
    dialog.showModal();
  });
  source.addEventListener("change", () => {
    arranged.checked = false;
    pages.value = sources[source.value].selection;
    updatePageActions();
    rotation.value = sources[source.value].rotation || 0;
    result.value = "";
    progress.textContent = "";
    updateResultActions();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", (event) => { if (run.disabled) event.preventDefault(); });
  result.addEventListener("input", updateResultActions);
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(result.value);
      if (dialog.open && !run.disabled) progress.textContent = "Recognized text copied.";
    } catch {
      if (!dialog.open || run.disabled) return;
      result.select();
      progress.textContent = "Clipboard unavailable. Use your keyboard to copy the selected text.";
    }
  });
  download.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([result.value], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    const name = sources[source.value].file.name.replace(/\.pdf$/i, "").trim();
    link.download = (name || "scan") + "-recognized.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (run.disabled) return;
    const moveFocus = dialog.contains(document.activeElement);
    const controls = [source, pages, rotation, layout, run, close, result, pageLabels];
    if (moveFocus) progress.focus();
    for (const control of controls) control.disabled = true;
    updatePageActions();
    updateResultActions();
    let raster;
    let worker;
    let activePage;
    const recognized = [];
    const canvas = document.createElement("canvas");
    try {
      const item = sources[source.value];
      const entries = arranged.checked
        ? sourcePages(item).filter(({ index }) => index !== null)
        : parsePages(pages.value, item.document.getPageCount()).map(index => ({ index, rotation: 0 }));
      if (!entries.length) throw new Error("The arrangement has no source pages to recognize.");
      if (entries.length > 10) throw new Error("Select up to 10 pages per recognition run.");
      stopRequested = false;
      stop.disabled = false;
      stop.hidden = false;
      stop.textContent = "Cancel recognition";
      if (document.activeElement === progress) stop.focus();
      progress.textContent = "Loading English recognition…";
      raster = openPdfRaster(new Uint8Array(await item.file.arrayBuffer()));
      const pdf = await raster.promise;
      if (stopRequested) {
        progress.textContent = "Recognition cancelled before the first page.";
        return;
      }
      const base = new URL("./assets/vendor/ocr/", import.meta.url).href;
      worker = await window.Tesseract.createWorker("eng", 1, {
        corePath: base,
        langPath: base,
        workerPath: base + "worker.min.js",
        workerBlobURL: false,
        errorHandler: () => {},
      });
      if (!stopRequested && layout.value !== "default") {
        await worker.setParameters({ tessedit_pageseg_mode: layout.value });
      }
      if (stopRequested) {
        progress.textContent = "Recognition cancelled before the first page.";
        return;
      }
      stop.textContent = "Stop after current page";
      if (entries.length === 1) {
        if (document.activeElement === stop) progress.focus();
        stop.hidden = true;
      }
      for (const { index, rotation: pageRotation } of entries) {
        activePage = index + 1;
        progress.textContent = `Recognizing page ${index + 1} (${recognized.length + 1} of ${entries.length})…`;
        await renderPdfPage(pdf, index, canvas, Number(rotation.value) + pageRotation);
        const { data } = await worker.recognize(canvas);
        const text = data.text.trim();
        recognized.push(pageLabels.checked && text ? `Source page ${activePage}\n${text}` : text);
        if (stopRequested) break;
      }
      result.value = recognized.join("\n\n").trim();
      const summary = result.value ? "Review the recognized text before downloading." : "No text was recognized.";
      progress.textContent = stopRequested ? `Stopped after ${recognized.length} of ${entries.length} pages. ${summary}` : summary;
    } catch (error) {
      const hasPartialText = recognized.some(Boolean);
      if (hasPartialText) result.value = recognized.join("\n\n").trim();
      const reason = error.message || "Recognition failed.";
      progress.textContent = activePage === undefined ? reason :
        `Could not recognize page ${activePage}. ${reason}${hasPartialText ? " Text from earlier pages is available below." : ""}`;
    } finally {
      await Promise.allSettled([worker?.terminate(), raster?.destroy()]);
      const restoreFocus = moveFocus && [stop, progress, document.body].includes(document.activeElement);
      canvas.width = canvas.height = 0;
      stop.hidden = true;
      for (const control of controls) control.disabled = false;
      updatePageActions();
      updateResultActions();
      if (dialog.open && restoreFocus) (result.value ? result : run).focus();
    }
  });
}
