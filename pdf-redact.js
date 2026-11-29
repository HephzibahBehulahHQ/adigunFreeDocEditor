import { openPdfRaster, renderPdfPage } from "./pdf-render.js";
import { parsePages } from "./pdf-pages.js";

function paintMarks(canvas, marks) {
  const context = canvas.getContext("2d");
  context.fillStyle = "#000";
  for (const [left, top, right, bottom] of marks) {
    const x = Math.floor(left * canvas.width);
    const y = Math.floor(top * canvas.height);
    context.fillRect(x, y, Math.ceil(right * canvas.width) - x, Math.ceil(bottom * canvas.height) - y);
  }
}

export function bindPdfRedaction(sources, currentSourcePreview) {
  const dialog = document.querySelector("#pdf-redact-dialog");
  const { source, page, left, top, width, height, markPages } = dialog.querySelector("form").elements;
  const canvas = dialog.querySelector("canvas");
  const status = dialog.querySelector("[role=status]");
  const undo = dialog.querySelector("[data-undo]");
  const clearPage = dialog.querySelector("[data-clear-page]");
  const nextMark = dialog.querySelector("[data-next-mark]");
  const summary = dialog.querySelector("#pdf-redact-summary");
  const mark = dialog.querySelector("button[type=submit]");
  const download = dialog.querySelector("[data-export]");
  const close = dialog.querySelector("[data-close]");
  const controls = [...dialog.querySelectorAll("button, input, select")];
  const marks = new Map();
  let raster;
  let pdf;
  let rotation = 0;
  let busy = false;
  let start;

  function setBusy(value) {
    busy = value;
    for (const control of controls) control.disabled = value;
    if (!value) {
      mark.disabled = canvas.hidden;
      page.disabled = !page.options.length;
      undo.disabled = clearPage.disabled = !marks.get(page.selectedIndex)?.length;
      nextMark.disabled = ![...marks.keys()].some(index => index !== page.selectedIndex);
      download.disabled = !marks.size;
      const total = [...marks.values()].reduce((count, regions) => count + regions.length, 0);
      summary.hidden = total === 0;
      summary.textContent = total ? `${total} ${total === 1 ? "mark" : "marks"} across ${marks.size} ${marks.size === 1 ? "page" : "pages"}.` : "";
    }
  }

  function updatePageLabel(index) {
    const count = marks.get(index)?.length ?? 0;
    const option = page.options[index];
    option.textContent = count ? `${option.value} (${count} ${count === 1 ? "mark" : "marks"})` : option.value;
  }

  async function preview() {
    setBusy(true);
    canvas.hidden = true;
    try {
      await renderPdfPage(pdf, page.selectedIndex, canvas, rotation);
      const regions = marks.get(page.selectedIndex) || [];
      paintMarks(canvas, regions);
      canvas.hidden = false;
      status.textContent = `Page ${page.value} of ${pdf.numPages}. ${regions.length} marked areas on this page.`;
    } catch {
      status.textContent = `Could not render page ${page.value}. Select another page or source PDF.`;
    } finally { setBusy(false); }
  }

  async function loadSource(initialPage = 1) {
    setBusy(true);
    canvas.hidden = true;
    status.textContent = "Opening the PDF…";
    try {
      await raster?.destroy();
      pdf = undefined;
      const item = sources[source.value];
      rotation = item.rotation ?? 0;
      raster = openPdfRaster(new Uint8Array(await item.file.arrayBuffer()));
      pdf = await raster.promise;
      if (pdf.numPages > 30) throw new Error("Redaction supports PDFs with up to 30 pages.");
      page.replaceChildren(...Array.from({ length: pdf.numPages }, (_, index) => new Option(index + 1, index + 1)));
      page.selectedIndex = Math.min(pdf.numPages, Math.max(1, initialPage)) - 1;
      await preview();
    } catch (error) {
      status.textContent = error.message || "Could not open the PDF.";
      page.replaceChildren();
    } finally { setBusy(false); }
  }

  document.querySelector("#pdf-redact").addEventListener("click", () => {
    const preview = currentSourcePreview();
    source.replaceChildren(...sources.map((item, index) => new Option(item.file.name, index)));
    source.selectedIndex = preview.index;
    markPages.value = "";
    dialog.showModal();
    void loadSource(preview.page);
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", (event) => { if (busy) event.preventDefault(); });
  dialog.addEventListener("close", () => {
    void raster?.destroy().catch(() => {});
    raster = pdf = start = undefined;
    canvas.width = canvas.height = 0;
    marks.clear();
  });
  source.addEventListener("change", () => {
    marks.clear();
    markPages.value = "";
    void loadSource();
  });
  page.addEventListener("change", () => void preview());
  nextMark.addEventListener("click", () => {
    const otherPages = [...marks.keys()].filter(index => index !== page.selectedIndex).sort((a, b) => a - b);
    if (!otherPages.length || busy) return;
    page.selectedIndex = otherPages.find(index => index > page.selectedIndex) ?? otherPages[0];
    void preview().then(() => {
      if (dialog.open && document.activeElement === document.body) (nextMark.disabled ? page : nextMark).focus();
    });
  });

  function addMark(rect, indices = [page.selectedIndex]) {
    if (busy || canvas.hidden) return;
    for (const index of indices) {
      marks.set(index, [...(marks.get(index) || []), rect]);
      updatePageLabel(index);
    }
    if (indices.includes(page.selectedIndex)) paintMarks(canvas, [rect]);
    status.textContent = indices.length === 1 && indices[0] === page.selectedIndex ?
      `${marks.get(page.selectedIndex).length} marked areas on page ${page.value}.` :
      `Area marked on ${indices.length} ${indices.length === 1 ? "page" : "pages"}. Review each marked page before downloading.`;
    setBusy(false);
  }

  dialog.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy || !pdf || canvas.hidden) return;
    const [x, y, w, h] = [left, top, width, height].map((field) => Number(field.value) / 100);
    if (x + w > 1 || y + h > 1) {
      status.textContent = "The area must fit inside the page.";
      return;
    }
    try {
      const indices = markPages.value.trim() ? parsePages(markPages.value, pdf.numPages) : undefined;
      addMark([x, y, x + w, y + h], indices);
    } catch (error) {
      status.textContent = error.message;
    }
  });
  function point(event) {
    const box = canvas.getBoundingClientRect();
    const clamp = (value) => Math.max(0, Math.min(1, value));
    return [clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height)];
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (busy || event.button !== 0 || !event.isPrimary) return;
    start = point(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointercancel", () => { start = undefined; });
  canvas.addEventListener("pointerup", (event) => {
    if (!start || !event.isPrimary) return;
    const [x, y] = point(event);
    const [a, b] = start;
    start = undefined;
    if (Math.abs(x - a) < 0.003 || Math.abs(y - b) < 0.003) return;
    addMark([Math.min(x, a), Math.min(y, b), Math.max(x, a), Math.max(y, b)]);
  });
  undo.addEventListener("click", () => {
    const index = page.selectedIndex;
    const regions = marks.get(index);
    regions.pop();
    if (!regions.length) marks.delete(index);
    updatePageLabel(index);
    void preview();
  });
  clearPage.addEventListener("click", () => {
    const index = page.selectedIndex;
    if (busy || !marks.delete(index)) return;
    updatePageLabel(index);
    void preview().finally(() => {
      if (dialog.open && [clearPage, document.body].includes(document.activeElement)) page.focus();
    });
  });
  download.addEventListener("click", async () => {
    if (!marks.size || busy) return;
    setBusy(true);
    const surface = document.createElement("canvas");
    let currentPage;
    try {
      const output = await window.PDFLib.PDFDocument.create({ updateMetadata: false });
      for (let index = 0; index < pdf.numPages; index++) {
        currentPage = index + 1;
        status.textContent = `Flattening page ${index + 1} of ${pdf.numPages}…`;
        const size = await renderPdfPage(pdf, index, surface, rotation);
        paintMarks(surface, marks.get(index) || []);
        const png = await new Promise((resolve) => surface.toBlob(resolve, "image/png"));
        if (!png) throw new Error("Could not flatten a page.");
        const image = await output.embedPng(await png.arrayBuffer());
        output.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
      }
      currentPage = undefined;
      const url = URL.createObjectURL(new Blob([await output.save()], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = sources[source.value].file.name.replace(/\.pdf$/i, "") + "-redacted.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = "Redacted copy downloaded. Review it before sharing.";
    } catch {
      status.textContent = currentPage === undefined ? "Could not save the redacted copy. No file was downloaded."
        : `Could not flatten page ${currentPage}. No file was downloaded.`;
    } finally {
      surface.width = surface.height = 0;
      setBusy(false);
    }
  });
}
