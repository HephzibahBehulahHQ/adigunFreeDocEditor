import { calculateWorkbook, cellAddress, conditionalFill, displayCell, hiddenFilterRows, normalizePrintSettings } from "./sheet-model.js";

export function bindSheetPrinting({ activeSheet, activeWorkbook, selection, change }) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("sheet-print-dialog");
  const form = dialog.querySelector("form");
  const error = form.querySelector("[role=status]");
  const output = $("sheet-print-layout");
  const marginSides = ["top", "right", "bottom", "left"];
  const printMargins = document.createElement("style");
  printMargins.media = "print";
  document.head.append(printMargins);
  function chosenSettings() {
    const { range, paper, orientation, grid, repeat } = form.elements;
    const settings = normalizePrintSettings({
      range: range.value.trim(), paper: paper.value, orientation: orientation.value, grid: grid.checked, repeat: repeat.checked,
      scale: Number(form.elements.scale.value),
      margins: Object.fromEntries(marginSides.map((side) => [side, form.elements[side].valueAsNumber])),
    });
    if (range.value.trim() && !settings.range) throw new Error("Enter a range such as A1:F25.");
    const last = settings.range.split(":").at(-1);
    const sheet = activeSheet();
    if (last && (Number(last.slice(1)) > sheet.rows || last.charCodeAt(0) - 64 > sheet.columns)) {
      throw new Error("The print range exceeds the sheet.");
    }
    return settings;
  }
  $("sheet-print-settings").addEventListener("click", () => {
    const settings = normalizePrintSettings(activeSheet().print);
    for (const key of ["range", "paper", "orientation"]) form.elements[key].value = settings[key];
    const scale = form.elements.scale;
    scale.querySelector("[data-imported-scale]")?.remove();
    if (![...scale.options].some((option) => option.value === String(settings.scale))) {
      const option = new Option(settings.scale + "%", settings.scale);
      option.dataset.importedScale = "";
      scale.append(option);
    }
    scale.value = settings.scale;
    if (!settings.range) form.elements.range.value = selection();
    for (const key of ["grid", "repeat"]) form.elements[key].checked = settings[key];
    for (const side of marginSides) form.elements[side].value = settings.margins[side];
    error.textContent = "";
    dialog.showModal();
  });
  form.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      change(chosenSettings());
      dialog.close();
      if (event.submitter?.dataset.preview !== undefined) window.print();
    } catch (reason) { error.textContent = reason.message; }
  });
  $("workbook-print").addEventListener("click", () => window.print());

  window.addEventListener("beforeprint", () => {
    const workbook = activeWorkbook();
    const sheet = activeSheet();
    const settings = normalizePrintSettings(sheet.print);
    const pageName = "adigun-sheet-" + settings.paper + (settings.orientation === "landscape" ? "-wide" : "");
    printMargins.textContent = `@page ${pageName} { margin: ${marginSides.map((side) => settings.margins[side] + "mm").join(" ")}; }`;
    const values = calculateWorkbook(workbook.sheets, workbook.active, workbook.date1904, workbook.namedRanges);
    const fillAt = conditionalFill(sheet.conditionalRule);
    const hidden = hiddenFilterRows(sheet.filter, values);
    for (const row of sheet.hiddenRows ?? []) hidden.add(row);
    const hiddenColumns = new Set(sheet.hiddenColumns ?? []);
    const addresses = Object.keys(sheet.cells);
    const lastUsedRow = Math.max(1, ...addresses.map((address) => Number(address.slice(1))));
    const lastUsedColumn = Math.max(1, ...addresses.map((address) => address.charCodeAt(0) - 64));
    const [start, end = start] = settings.range.split(":");
    const firstRow = start ? Number(start.slice(1)) : 1;
    const lastRow = end ? Number(end.slice(1)) : lastUsedRow;
    const firstColumn = start ? start.charCodeAt(0) - 65 : 0;
    const lastColumn = end ? end.charCodeAt(0) - 65 : lastUsedColumn - 1;
    const columns = Array.from({ length: lastColumn - firstColumn + 1 }, (_, index) => firstColumn + index)
      .filter((column) => !hiddenColumns.has(column + 1));
    output.dataset.paper = settings.paper;
    output.dataset.orientation = settings.orientation;
    const title = document.createElement("h1");
    title.textContent = workbook.name + " · " + (sheet.name || `Sheet ${workbook.active + 1}`);
    const table = document.createElement("table");
    if (settings.scale !== "fit") table.style.zoom = settings.scale + "%";
    table.classList.toggle("sheet-print-gridlines", settings.grid);
    if (columns.some((column) => sheet.columnWidths?.[column + 1])) {
      const widths = columns.map((column) => sheet.columnWidths?.[column + 1] ?? 104);
      const total = widths.reduce((sum, width) => sum + width, 0);
      const group = document.createElement("colgroup");
      for (const width of widths) {
        const column = document.createElement("col");
        column.style.width = `${100 * width / total}%`;
        group.append(column);
      }
      table.append(group);
    }
    const heading = settings.repeat ? table.createTHead() : null;
    const body = table.createTBody();
    for (let row = firstRow; row <= lastRow; row++) {
      if (hidden.has(row) || !columns.length) continue;
      const line = (heading && !heading.rows.length ? heading : body).insertRow();
      if (sheet.rowHeights?.[row]) line.style.height = `${sheet.rowHeights[row]}px`;
      for (const column of columns) {
        const address = cellAddress(row - 1, column);
        const cell = line.insertCell();
        const value = values(address);
        cell.textContent = displayCell(value, sheet.formats?.[address], undefined, workbook.date1904);
        const style = sheet.styles?.[address] ?? {};
        const fill = fillAt(address, value) || style.fill;
        if (fill) cell.style.background = "#" + fill;
        if (style.color) cell.style.color = "#" + style.color;
        if (style.font) cell.style.fontFamily = style.font;
        if (style.size) cell.style.fontSize = style.size + "pt";
        if (style.bold) cell.style.fontWeight = "bold";
        if (style.italic) cell.style.fontStyle = "italic";
        if (style.underline) cell.style.textDecoration = "underline";
        if (style.align) cell.style.textAlign = style.align;
        if (style.border) cell.style.border = "1px solid #75839c";
      }
    }
    output.replaceChildren(title, table);
  });
}
