import { buildPdf, compressPdf, sourcePages } from "./pdf-pages.js";
import { takePdfForWorkspace } from "./pdf-handoff.js";
import { bindPdfOcr } from "./pdf-ocr.js";
import { bindPdfRedaction } from "./pdf-redact.js";
import { bindPdfForms } from "./pdf-forms.js";
import { bindPdfNavigation } from "./pdf-navigation.js";
import { bindPdfComments } from "./pdf-comments.js";
import { bindPdfOrganizer } from "./pdf-organize.js";
import { bindPdfText } from "./pdf-text.js";
import { bindPdfCrop } from "./pdf-crop.js";

const $ = (id) => document.getElementById(id);
const sources = [];
bindPdfOcr(sources, currentSourcePreview);
bindPdfRedaction(sources, currentSourcePreview);
bindPdfForms(sources, showGeneratedPreview, currentSourcePreview);
const { close: closeNavigation, currentPage: currentNavigationPage, syncSourceOrder } =
  bindPdfNavigation(sources, showPreview, currentSourcePreview);
bindPdfComments(sources, showGeneratedPreview, currentSourcePreview);
bindPdfOrganizer(sources, () => {
  render({ keepNavigation: true });
  status("Page arrangement applied to the output.");
}, currentSourcePreview);
bindPdfText(sources, showGeneratedPreview, currentSourcePreview);
bindPdfCrop(sources, showGeneratedPreview, currentSourcePreview);
function showGeneratedPreview(file, page) {
  closeNavigation();
  showPreview(file, page);
}
const preview = $("pdf-preview");
const addPreview = $("pdf-add-preview");
let previewUrl;
let previewFile;
let previewPage;
let busy = false;
const status = (message) => { $("pdf-status").textContent = message; };

function clearPreview() {
  preview.hidden = true;
  preview.removeAttribute("src");
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
  previewFile = previewPage = undefined;
  addPreview.hidden = true;
  $("pdf-view-status").textContent = "No PDF open";
}

function currentSourcePreview() {
  const active = currentNavigationPage() ?? { file: previewFile, page: previewPage };
  const index = sources.findIndex(({ file }) => file === active.file);
  return index >= 0 ? { index, page: active.page } : { index: 0 };
}

function showPreview(file, page) {
  clearPreview();
  previewFile = file;
  previewPage = page;
  previewUrl = URL.createObjectURL(file);
  preview.title = "PDF preview: " + file.name;
  preview.src = page ? previewUrl + "#page=" + page : previewUrl;
  preview.hidden = false;
  updatePreviewAction();
  $("pdf-view-status").textContent = "Browser preview";
}

function updatePreviewAction() {
  addPreview.hidden = !previewFile || sources.some(({ file }) => file === previewFile);
  addPreview.disabled = busy;
}

function showOutputCount() {
  const output = $("pdf-output-status");
  try {
    const count = sources.reduce((total, source) => total + sourcePages(source).length, 0);
    output.textContent = `${count} ${count === 1 ? "page" : "pages"} selected for output`;
  } catch {
    output.textContent = "Check the output page ranges";
  }
}

function button(label, handler, disabled = false) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = "button button-outline";
  element.textContent = label;
  element.disabled = disabled || busy;
  element.addEventListener("click", handler);
  return element;
}

function render({ keepNavigation = false } = {}) {
  if (keepNavigation) syncSourceOrder();
  else closeNavigation();
  updatePreviewAction();
  $("pdf-organize").disabled = busy || sources.length === 0;
  $("pdf-text-open").disabled = busy || sources.length === 0;
  $("pdf-crop-open").disabled = busy || sources.length === 0;
  $("pdf-sign-open").disabled = busy || sources.length === 0;
  $("pdf-navigation-toggle").disabled = busy || sources.length === 0;
  $("pdf-comments-open").disabled = busy || sources.length === 0;
  $("pdf-form-open").disabled = busy || sources.length === 0;
  $("pdf-redact").disabled = busy || sources.length === 0;
  $("pdf-ocr").disabled = busy || sources.length === 0;
  $("pdf-compress-open").disabled = busy || sources.length === 0;
  $("pdf-add").disabled = busy;
  $("pdf-ocr-open").disabled = busy;
  $("pdf-export").disabled = busy || sources.length === 0;
  $("pdf-preview-output").disabled = busy || sources.length === 0;
  $("pdf-reset-pages").disabled = busy || sources.length === 0;
  for (const id of ["pdf-output-name", "pdf-page-numbers", "pdf-footer-text"]) $(id).disabled = busy;
  $("pdf-source-list").replaceChildren(...sources.map((source, index) => {
    const item = document.createElement("li");
    item.className = "pdf-source";
    const title = document.createElement("strong");
    title.textContent = source.file.name + " · " + source.document.getPageCount() + " pages" +
      (source.plan ? ` · ${source.plan.length} arranged for export` : "");
    const pages = document.createElement("label");
    pages.textContent = "Pages";
    const field = document.createElement("input");
    field.value = source.selection;
    field.placeholder = "All pages";
    field.maxLength = 800;
    field.disabled = busy || Boolean(source.plan);
    const rangeError = document.createElement("span");
    rangeError.id = `pdf-source-range-error-${index}`;
    rangeError.hidden = true;
    field.setAttribute("aria-describedby", rangeError.id);
    field.addEventListener("input", () => {
      source.selection = field.value;
      showOutputCount();
      if (rangeError.hidden) return;
      try {
        sourcePages(source);
        rangeError.hidden = true;
        rangeError.textContent = "";
        field.removeAttribute("aria-invalid");
        status(`Page range corrected for ${source.file.name}.`);
      } catch (error) {
        rangeError.textContent = error.message;
      }
    });
    pages.append(field, rangeError);
    const rotations = document.createElement("label");
    rotations.textContent = "Rotation";
    const select = document.createElement("select");
    for (const [value, label] of [[0, "Original"], [90, "90° clockwise"], [180, "180°"], [270, "90° counterclockwise"]]) {
      select.add(new Option(label, value));
    }
    select.value = source.rotation;
    select.disabled = busy;
    select.addEventListener("change", () => { source.rotation = Number(select.value); });
    rotations.append(select);
    const actions = document.createElement("div");
    actions.className = "slides-actions";
    const move = (delta) => {
      const destination = index + delta;
      [sources[index], sources[destination]] = [sources[destination], sources[index]];
      render({ keepNavigation: true });
      $("pdf-source-list").children[destination].querySelector("button").focus();
    };
    actions.append(
      button("Preview", () => { closeNavigation(); showPreview(source.file); }),
      button("Up", () => move(-1), index === 0),
      button("Down", () => move(1), index === sources.length - 1),
      button("Remove", () => {
        const removedPreview = (currentNavigationPage()?.file ?? previewFile) === source.file;
        if (removedPreview) closeNavigation();
        sources.splice(index, 1);
        if (removedPreview && sources.length) showPreview(sources[Math.min(index, sources.length - 1)].file);
        else if (removedPreview || !sources.length) clearPreview();
        render({ keepNavigation: !removedPreview && sources.length > 0 });
        const neighboringRow = $("pdf-source-list").children[Math.min(index, sources.length - 1)];
        (neighboringRow?.querySelector("button") ?? $("pdf-add")).focus();
      }),
    );
    item.append(title, pages, rotations, actions);
    return item;
  }));
  showOutputCount();
}

for (const id of ["pdf-add", "pdf-ocr-open"]) {
  $(id).addEventListener("click", () => $("pdf-files").click());
}
$("pdf-files").addEventListener("change", (event) => {
  const files = [...event.target.files];
  event.target.value = "";
  void addPdfFiles(files);
});
addPreview.addEventListener("click", async () => {
  if (addPreview.hidden || busy) return;
  const restoreFocus = document.activeElement === addPreview;
  await addPdfFiles([previewFile]);
  if (restoreFocus && addPreview.hidden && [addPreview, document.body].includes(document.activeElement)) {
    $("pdf-navigation-toggle").focus();
  }
});

async function addPdfFiles(files) {
  if (busy || !files.length) return;
  busy = true;
  render({ keepNavigation: true });
  let added = 0;
  const rejected = [];
  for (const file of files) {
    if (sources.length >= 10 || sources.reduce((sum, item) => sum + item.file.size, file.size) > 40 * 1024 * 1024) {
      rejected.push("Keep up to 10 PDFs and 40 MB total.");
      break;
    }
    try {
      const document = await window.PDFLib.PDFDocument.load(await file.arrayBuffer());
      const count = document.getPageCount();
      if (!count || count > 200) throw new Error();
      sources.push({ file, document, selection: "", rotation: 0 });
      added++;
    } catch { rejected.push(`Could not open ${file.name}. Use an unencrypted PDF with up to 200 pages.`); }
  }
  busy = false;
  render({ keepNavigation: true });
  if (added && preview.hidden && !currentNavigationPage()) showPreview(sources[0].file);
  status(rejected[0] || `${added} ${added === 1 ? "PDF" : "PDFs"} added`);
}

$("pdf-reset-pages").addEventListener("click", () => {
  for (const source of sources) { source.selection = ""; source.rotation = 0; source.plan = undefined; }
  render({ keepNavigation: true });
  status("All source pages and original rotations restored.");
});

async function outputPages(show) {
  if (busy) return;
  for (const [index, source] of sources.entries()) {
    try {
      sourcePages(source);
    } catch (error) {
      const rangeField = $("pdf-source-list").children[index].querySelector("input");
      const rangeError = $(rangeField.getAttribute("aria-describedby"));
      rangeError.textContent = error.message;
      rangeError.hidden = false;
      rangeField.setAttribute("aria-invalid", "true");
      rangeField.focus();
      status(`${source.file.name}: ${error.message}`);
      return;
    }
  }
  const requestedName = $("pdf-output-name").value.trim().replace(/\.pdf$/i, "");
  const baseName = requestedName.replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").replace(/[. ]+$/, "");
  const reservedName = /^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³]) *(?:\.|$)/i.test(baseName);
  const outputName = (reservedName ? "_" : "") + (baseName || "adigun-selected-pages") + ".pdf";
  busy = true;
  render({ keepNavigation: true });
  status(`Preparing ${outputName}…`);
  try {
    const bytes = await buildPdf(sources, window.PDFLib, {
      numberPages: $("pdf-page-numbers").checked,
      footer: $("pdf-footer-text").value.trim(),
    });
    if (show) {
      closeNavigation();
      showPreview(new File([bytes], outputName, { type: "application/pdf" }));
      status(`Previewing ${outputName}`);
      return;
    }
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = outputName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status(`Download started for ${outputName}`);
  } catch (error) { status(error.message || "Could not export the selected pages."); }
  finally {
    busy = false;
    render({ keepNavigation: true });
    $(show ? "pdf-preview-output" : "pdf-export").focus();
  }
}
$("pdf-export").addEventListener("click", () => void outputPages(false));
$("pdf-preview-output").addEventListener("click", () => void outputPages(true));

const compressDialog = $("pdf-compress-dialog");
const compressForm = compressDialog.querySelector("form");
const compressSource = compressForm.elements.source;
const compressStatus = compressDialog.querySelector("[role=status]");
const compressSubmit = compressForm.querySelector('[type="submit"]');
const closeCompression = compressForm.querySelector("[data-close]");
$("pdf-compress-open").addEventListener("click", () => {
  compressSource.replaceChildren(...sources.map(({ file }, index) => new Option(file.name, index)));
  compressSource.selectedIndex = currentSourcePreview().index;
  compressStatus.textContent = "";
  compressDialog.showModal();
});
compressSource.addEventListener("change", () => { compressStatus.textContent = ""; });
closeCompression.addEventListener("click", () => compressDialog.close());
compressDialog.addEventListener("cancel", (event) => { if (compressSubmit.disabled) event.preventDefault(); });
compressForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (compressSubmit.disabled) return;
  const file = sources[Number(compressSource.value)]?.file;
  if (!file) return;
  compressSource.disabled = compressSubmit.disabled = closeCompression.disabled = true;
  compressStatus.textContent = "Compressing the PDF…";
  try {
    const bytes = await compressPdf(new Uint8Array(await file.arrayBuffer()), window.PDFLib);
    if (!bytes) {
      compressStatus.textContent = "Lossless compression did not make this file smaller.";
      return;
    }
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name.replace(/\.pdf$/i, "") + "-compressed.pdf";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    const number = new Intl.NumberFormat();
    compressStatus.textContent = `Downloaded ${number.format(bytes.length)} bytes. Original: ${number.format(file.size)} bytes.`;
  } catch (error) {
    compressStatus.textContent = error.message || "Could not compress this PDF.";
  } finally {
    compressSource.disabled = compressSubmit.disabled = closeCompression.disabled = false;
    compressSubmit.focus();
  }
});
render();
void takePdfForWorkspace().then(file => file && addPdfFiles([file])).catch(() => {
  status("Choose the PDF again to open it in this workspace.");
});
