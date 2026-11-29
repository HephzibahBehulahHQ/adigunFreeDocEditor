import { buildPdf, flattenPdfForm, sourcePages } from "./pdf-pages.js";

export function bindPdfOrganizer(sources, onSave, currentSourcePreview) {
  const dialog = document.querySelector("#pdf-organize-dialog");
  const list = dialog.querySelector("ol");
  const sourcePicker = dialog.querySelector("select");
  const notice = dialog.querySelector("[role=status]");
  const selection = dialog.querySelector("[data-selection]");
  const selectAll = dialog.querySelector("[data-select-all]");
  const apply = dialog.querySelector("[data-apply]");
  const undo = dialog.querySelector("[data-undo]");
  const redo = dialog.querySelector("[data-redo]");
  const download = dialog.querySelector("[data-extract]");
  const split = dialog.querySelector("[data-split]");
  const splitSize = dialog.querySelector("[data-split-size]");
  const close = dialog.querySelector("[data-close]");
  const flatten = dialog.querySelector("[data-flatten]");
  let plan = [];
  let history = [];
  let future = [];
  let savedPlan = [];
  let activeSource;
  let busy = false;

  function change(update, focus) {
    history.push(plan.map((entry) => ({ ...entry })));
    if (history.length > 30) history.shift();
    future = [];
    update();
    render();
    list.children[focus]?.querySelector("button:not(:disabled)")?.focus();
  }

  function updateActions() {
    apply.disabled = busy || !plan.length;
    undo.disabled = busy || !history.length;
    redo.disabled = busy || !future.length;
    const selected = plan.flatMap((entry, index) => entry.selected ? [index + 1] : []);
    selectAll.disabled = busy || !plan.length;
    selectAll.checked = plan.length > 0 && selected.length === plan.length;
    selectAll.indeterminate = selected.length > 0 && selected.length < plan.length;
    download.disabled = busy || !selected.length;
    selection.textContent = selected.length ? `Selected for extract (${selected.length}): ${selected.join(", ")}` : "No pages selected for extract";
    split.disabled = busy || plan.length < 2;
    splitSize.disabled = split.disabled;
    splitSize.max = String(Math.max(1, plan.length - 1));
    close.disabled = sourcePicker.disabled = busy;
    flatten.disabled = busy;
  }

  function render() {
    const hasRoom = plan.length < 200;
    list.replaceChildren(...plan.map((entry, index) => {
      const item = document.createElement("li");
      const select = document.createElement("input");
      select.type = "checkbox";
      select.disabled = busy;
      select.checked = entry.selected;
      select.setAttribute("aria-label", `Select output page ${index + 1} for extraction`);
      select.addEventListener("change", () => { entry.selected = select.checked; updateActions(); });
      const title = document.createElement("span");
      const description = entry.index === null ? "Blank page" : `Source ${entry.index + 1}`;
      title.textContent = `Output ${index + 1} · ${description}${entry.rotation ? ` · +${entry.rotation}°` : ""}`;
      const actions = document.createElement("div");
      actions.className = "slides-actions";
      function command(label, update, disabled, focus) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button button-outline";
        button.textContent = label;
        button.disabled = busy || disabled;
        button.setAttribute("aria-label", `${label}, output page ${index + 1}`);
        button.addEventListener("click", () => change(update, focus));
        return button;
      }
      const move = (target) => {
        [plan[index], plan[target]] = [plan[target], plan[index]];
      };
      actions.append(
        command("Up", () => move(index - 1), index === 0, index - 1),
        command("Down", () => move(index + 1), index + 1 === plan.length, index + 1),
        command("Rotate +90°", () => { entry.rotation = (entry.rotation + 90) % 360; }, false, index),
        command("Duplicate", () => plan.splice(index + 1, 0, { ...entry, selected: false }), !hasRoom, index + 1),
        command("Insert blank after", () => plan.splice(index + 1, 0, { index: null, rotation: 0, selected: false }), !hasRoom, index + 1),
        command("Remove", () => plan.splice(index, 1), plan.length === 1, Math.min(index, plan.length - 2)),
      );
      item.append(select, title, actions);
      return item;
    }));
    updateActions();
  }

  function load() {
    activeSource = sourcePicker.value;
    history = [];
    future = [];
    savedPlan = [];
    plan = [];
    flatten.checked = false;
    splitSize.value = "1";
    try {
      plan = sourcePages(sources[activeSource]).map((entry) => ({ ...entry, selected: false }));
      savedPlan = plan.map(({ index, rotation }) => ({ index, rotation }));
      notice.textContent = "Arrange the output pages or select pages for a separate extract.";
    } catch (error) { notice.textContent = error.message; }
    render();
  }

  const discard = () => (savedPlan.length === plan.length &&
    plan.every(({ index, rotation }, position) => index === savedPlan[position].index && rotation === savedPlan[position].rotation)) ||
    window.confirm("Discard the unsaved page arrangement?");
  selectAll.addEventListener("change", () => {
    for (const entry of plan) entry.selected = selectAll.checked;
    render();
  });
  document.querySelector("#pdf-organize").addEventListener("click", () => {
    sourcePicker.replaceChildren(...sources.map((item, index) => new Option(item.file.name, index)));
    sourcePicker.selectedIndex = currentSourcePreview().index;
    load();
    dialog.showModal();
  });
  sourcePicker.addEventListener("change", () => {
    if (discard()) load();
    else sourcePicker.value = activeSource;
  });
  function restore(from, to, label) {
    if (busy || !from.length) return;
    to.push(plan.map((entry) => ({ ...entry })));
    plan = from.pop();
    render();
    if (document.activeElement === document.body) (undo.disabled ? redo : undo).focus();
    notice.textContent = label;
  }
  undo.addEventListener("click", () => restore(history, future, "Page arrangement change undone."));
  redo.addEventListener("click", () => restore(future, history, "Page arrangement change redone."));
  dialog.addEventListener("keydown", (event) => {
    if (event.altKey || !(event.ctrlKey || event.metaKey) || event.target.closest('select, input:not([type="checkbox"])')) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    (key === "y" || event.shiftKey ? redo : undo).click();
  });
  apply.addEventListener("click", () => {
    sources[activeSource].plan = plan.map(({ index, rotation }) => ({ index, rotation }));
    history = [];
    dialog.close();
    onSave();
  });
  close.addEventListener("click", () => { if (!busy && discard()) dialog.close(); });
  dialog.addEventListener("cancel", (event) => { if (busy || !discard()) event.preventDefault(); });
  async function exportPages(separate) {
    const selected = separate ? plan : plan.filter((entry) => entry.selected);
    if (busy || !selected.length || (separate && !splitSize.reportValidity())) return;
    const groupSize = separate ? splitSize.valueAsNumber : selected.length;
    if (!Number.isInteger(groupSize) || groupSize < 1 || (separate && groupSize >= selected.length)) return;
    busy = true;
    render();
    try {
      const item = sources[activeSource];
      const lib = window.PDFLib;
      const sourceDocument = flatten.checked ? await flattenPdfForm(item, lib) : item.document;
      const copyPages = (group) => buildPdf([{ ...item, document: sourceDocument, plan: group }], lib);
      let bytes;
      let count = 0;
      if (separate) {
        const files = {};
        let totalBytes = 0;
        for (let start = 0; start < selected.length; start += groupSize) {
          const part = await copyPages(selected.slice(start, start + groupSize));
          totalBytes += part.length;
          if (totalBytes > 100 * 1024 * 1024) throw new Error("The split files exceed 100 MB. Split a smaller arrangement.");
          files[`part-${String(++count).padStart(3, "0")}.pdf`] = part;
        }
        bytes = window.fflate.zipSync(files, { level: 0 });
      } else bytes = await copyPages(selected);
      const url = URL.createObjectURL(new Blob([bytes], { type: separate ? "application/zip" : "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = item.file.name.replace(/\.pdf$/i, "") + (separate ? "-split.zip" : "-extract.pdf");
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notice.textContent = separate ? `Downloaded ${count} PDFs in one ZIP.` : "Selected pages downloaded as a separate PDF.";
    } catch (error) { notice.textContent = error.message || "Could not export the pages."; }
    finally { busy = false; render(); }
  }
  download.addEventListener("click", () => void exportPages(false));
  split.addEventListener("click", () => void exportPages(true));
}
