import { buildPivot, calculateWorkbook, cellAddress, chartValues, conditionalFill, displayCell, hiddenFilterRows, maxCellLength, maxColumns, maxRows, normalizeCellLink, normalizeCellStyle, normalizeConditionalRule, normalizeNamedRange, normalizeNamedRanges, normalizeHiddenIndices, normalizeFreezeCount, normalizeSheetSizes, sheetSizeLimits, normalizeSheetProtection, normalizeSheetTable, normalizeSheetTables, normalizeWorkbookProtection, numberFormats, protectionCredentials, parseChartRange, parseCsv, parseSheetFilter, removeDuplicateRecords, renameSheetReferences, sheetTableHeaders, sheetTablesOverlap, shiftCellFormula, sortSheetRange, splitColumnText, spreadsheetFonts, toCsv, validationOptions, workbookLinkTarget, workbookProtectionCredentials } from "./sheet-model.js";
import { exportWorkbook, importWorkbook, xlsxMime } from "./sheet-xlsx.js";
import { bindSheetPrinting } from "./sheet-print.js";
import { normalizeCellNote } from "./sheet-notes-xlsx.js";
import { pivotSourceIssue } from "./sheet-pivot-xlsx.js";

const $ = (id) => document.getElementById(id);
const storageKey = "adigun-sheets-v1";
const maxSheets = 12;
const defaultWorkbookName = "Untitled workbook";
const blankSheet = () => ({ rows: 20, columns: 8, cells: {}, formats: {} });

function linkedWorksheet(link) {
  const cell = workbookLinkTarget(link);
  const target = cell ? { sheet: cell.sheet, range: cell.address } :
    workbook.namedRanges?.find(({ name }) => name.toUpperCase() === link.slice(1).toUpperCase());
  const index = workbook.sheets.findIndex((sheet, position) => sheetName(position).toUpperCase() === target?.sheet.toUpperCase());
  return { target, index };
}

function retargetSheetLinks(sheet, names) {
  for (const [address, link] of Object.entries(sheet.links ?? {})) {
    const target = workbookLinkTarget(link);
    const name = target && names.get(target.sheet.toUpperCase());
    if (name) sheet.links[address] = normalizeCellLink("#'" + name.replaceAll("'", "''") + "'!" + target.address);
  }
}
const validAddress = /^[A-Z](?:[1-9]\d{0,3})$/;
const grid = $("sheet-grid");
const gridViewport = grid.parentElement;
const renderedRows = new Map();
let visibleRows = [];
let rowOffsets = [];
let displayedFrozenColumns = 0;
let frozenColumnWidth = 0;
let rowValueAt;
let pendingGridFrame;
let workbook = { name: defaultWorkbookName, active: 0, sheets: [blankSheet()] };
let selectedAddress = "A1";
let selectedRange = null;
const undoStack = [];
const redoStack = [];
let editingAddress;
let cellCaretMode = false;

try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(stored?.sheets) && stored.sheets.length) {
    const sheets = stored.sheets.slice(0, maxSheets).map((item, index) => ({
      name: typeof item?.name === "string" && item.name ? item.name.slice(0, 31) : `Sheet ${index + 1}`,
      rows: Math.max(20, Math.min(maxRows, Number.isInteger(item?.rows) ? item.rows : 20)),
      columns: Math.max(8, Math.min(maxColumns, Number.isInteger(item?.columns) ? item.columns : 8)),
      cells: Object.fromEntries(Object.entries(item?.cells ?? {}).filter(([key, value]) =>
        validAddress.test(key) && typeof value === "string" && value.length <= maxCellLength)),
      formats: Object.fromEntries(Object.entries(item?.formats ?? {}).filter(([key, value]) =>
        validAddress.test(key) && Object.hasOwn(numberFormats, value))),
      styles: Object.fromEntries(Object.entries(item?.styles ?? {}).filter(([key]) => validAddress.test(key))
        .map(([address, value]) => [address, normalizeCellStyle(value)])),
      freezeFirstRow: item?.freezeFirstRow === true,
      frozenRows: normalizeFreezeCount(item?.frozenRows, maxRows),
      frozenColumns: normalizeFreezeCount(item?.frozenColumns, maxColumns),
      hideHeadings: item?.hideHeadings === true,
      hideGridlines: item?.hideGridlines === true,
      hiddenRows: normalizeHiddenIndices(item?.hiddenRows, item?.rows),
      hiddenColumns: normalizeHiddenIndices(item?.hiddenColumns, maxColumns),
      rowHeights: normalizeSheetSizes(item?.rowHeights, maxRows, sheetSizeLimits.row),
      columnWidths: normalizeSheetSizes(item?.columnWidths, maxColumns, sheetSizeLimits.column),
      freezeFirstColumn: item?.freezeFirstColumn === true,
      zoomPercent: Number.isInteger(item?.zoomPercent) && item.zoomPercent >= 50 && item.zoomPercent <= 200 ? item.zoomPercent : 100,
      filter: parseSheetFilter(item?.filter),
      chart: parseChartRange(item?.chart?.range),
      tables: normalizeSheetTables(item?.tables ?? item?.table),
      conditionalRule: normalizeConditionalRule(item?.conditionalRule),
      hidden: item?.hidden === true,
      print: item?.print,
      protection: normalizeSheetProtection(item?.protection),
      unlockedCells: Object.fromEntries(Object.entries(item?.unlockedCells ?? {})
        .filter(([address, unlocked]) => validAddress.test(address) && unlocked === true)),
      validation: Object.fromEntries(Object.entries(item?.validation ?? {})
        .filter(([address, options]) => validAddress.test(address) && validationOptions(options).length)),
      links: Object.fromEntries(Object.entries(item?.links ?? {}).map(([address, url]) => [address, normalizeCellLink(url)])
        .filter(([address, url]) => validAddress.test(address) && url)),
      notes: Object.fromEntries(Object.entries(item?.notes ?? {}).map(([address, value]) => [address, normalizeCellNote(value)])
        .filter(([address, note]) => validAddress.test(address) && note)),
      pivot: item?.pivot && Number.isInteger(item.pivot.source) &&
        ["range", "group", "measure", "aggregate"].every((key) => typeof item.pivot[key] === "string" && item.pivot[key].length <= 25)
        ? item.pivot : undefined,
    }));
    let active = Number.isInteger(stored.active) ? Math.max(0, Math.min(stored.active, sheets.length - 1)) : 0;
    if (sheets[active].hidden) active = Math.max(0, sheets.findIndex((sheet) => !sheet.hidden));
    sheets[active].hidden = false;
    workbook = { name: typeof stored.name === "string" && stored.name.trim() ? stored.name.slice(0, 100) : defaultWorkbookName, active, sheets, date1904: stored.date1904 === true,
      namedRanges: normalizeNamedRanges(stored.namedRanges), protection: normalizeWorkbookProtection(stored.protection) };
  }
} catch {
  status("Local workbook could not be read.");
}

function status(message) { $("sheet-save").textContent = message; }
function currentSheet() { return workbook.sheets[workbook.active]; }
function workbookValues(index = workbook.active) { return calculateWorkbook(workbook.sheets, index, workbook.date1904, workbook.namedRanges); }
function sheetName(index) { return workbook.sheets[index].name || `Sheet ${index + 1}`; }

function isBlankWorkbook() {
  if (workbook.name !== defaultWorkbookName || workbook.sheets.length !== 1 || workbook.namedRanges?.length ||
    workbook.protection || workbook.date1904 || sheetName(0) !== "Sheet 1") return false;
  const sheet = workbook.sheets[0];
  const defaults = blankSheet();
  if (sheet.rows !== defaults.rows || sheet.columns !== defaults.columns) return false;
  const maps = [sheet.cells, sheet.formats, sheet.styles, sheet.validation, sheet.links, sheet.notes, sheet.unlockedCells, sheet.rowHeights, sheet.columnWidths];
  if (maps.some((entries) => entries && Object.keys(entries).length)) return false;
  return !(sheet.freezeFirstRow || sheet.freezeFirstColumn || sheet.frozenRows || sheet.frozenColumns || sheet.hideHeadings || sheet.hideGridlines ||
    (sheet.zoomPercent && sheet.zoomPercent !== 100) || sheet.filter || sheet.chart || sheet.tables?.length ||
    sheet.conditionalRule || sheet.print || sheet.protection || sheet.pivot || sheet.hiddenRows?.length || sheet.hiddenColumns?.length);
}

function uniqueName(base, used = new Set(workbook.sheets.map((_, index) => sheetName(index).toUpperCase()))) {
  const compact = base.slice(0, 31);
  if (!used.has(compact.toUpperCase())) return compact;
  for (let number = 2; ; number++) {
    const suffix = " " + number;
    const candidate = base.slice(0, 31 - suffix.length) + suffix;
    if (!used.has(candidate.toUpperCase())) return candidate;
  }
}

function updateHistoryButtons() {
  $("sheet-undo").disabled = !undoStack.length;
  $("sheet-redo").disabled = !redoStack.length;
}

function recordEdit(address) {
  if (address && editingAddress === address) return;
  undoStack.push(structuredClone(workbook));
  if (undoStack.length > 30) undoStack.shift();
  redoStack.length = 0;
  editingAddress = address;
  updateHistoryButtons();
}

function restoreEdit(from, to) {
  if (!from.length) return;
  to.push(workbook);
  workbook = from.pop();
  editingAddress = undefined;
  save();
  render();
  updateHistoryButtons();
}

$("sheet-undo").addEventListener("click", () => restoreEdit(undoStack, redoStack));
$("sheet-redo").addEventListener("click", () => restoreEdit(redoStack, undoStack));

function structureLocked() {
  return workbook.protection?.lockStructure === true;
}

function canChangeStructure() {
  if (!structureLocked()) return true;
  status("Unprotect the workbook structure to change its worksheets.");
  return false;
}

const tableDialog = $("sheet-table-dialog");
const tableForm = tableDialog.querySelector("form");
const tableMessage = tableDialog.querySelector("[role=status]");
const removeTable = tableDialog.querySelector("[data-remove]");
const tablePicker = tableForm.elements.selectedTable;
const tableNamesOn = (sheets) => sheets.flatMap((sheet) => (sheet.tables ?? []).map(({ name }) => name.toUpperCase()));
function availableTableName(prefix = "Table") {
  const used = new Set([...tableNamesOn(workbook.sheets), ...(workbook.namedRanges ?? []).map(({ name }) => name.toUpperCase())]);
  let suffix = 1;
  while (used.has((prefix + suffix).toUpperCase())) suffix++;
  return prefix + suffix;
}
function tableContains(table, address) {
  const column = address.charCodeAt(0) - 65;
  const row = Number(address.slice(1));
  return column >= table.firstColumn && column <= table.lastColumn && row >= table.firstRow && row <= table.lastRow;
}
function setTableDialogFields() {
  const table = currentSheet().tables?.find((entry) => entry.name === tablePicker.value);
  const bounds = selectedRange;
  const range = bounds ? cellAddress(bounds.firstRow, bounds.firstColumn) + ":" + cellAddress(bounds.lastRow, bounds.lastColumn) : "";
  tableForm.elements.tableName.value = table?.name ?? availableTableName();
  tableForm.elements.range.value = table?.range ?? range;
  removeTable.disabled = !table;
  tableMessage.textContent = "";
}
tablePicker.addEventListener("change", setTableDialogFields);
$("sheet-table").addEventListener("click", () => {
  const sheet = currentSheet();
  if (sheet.protection) return;
  const tables = sheet.tables ?? [];
  tablePicker.replaceChildren(new Option("New table", ""), ...tables.map(({ name }) => new Option(name, name)));
  tablePicker.value = tables.find((table) => tableContains(table, selectedAddress))?.name ?? "";
  setTableDialogFields();
  tableDialog.showModal();
});
tableDialog.querySelector("[data-close]").addEventListener("click", () => tableDialog.close());
tableForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const sheet = currentSheet();
  if (sheet.protection) return;
  const table = normalizeSheetTable({ name: tableForm.elements.tableName.value, range: tableForm.elements.range.value });
  if (!table || table.lastRow > sheet.rows || table.lastColumn >= sheet.columns) {
    tableMessage.textContent = "Enter a valid table name and a range inside the sheet with a header and a data row.";
    return;
  }
  if (!sheetTableHeaders(table, sheet.cells)) {
    tableMessage.textContent = "Use a unique, nonempty text header in each column.";
    return;
  }
  const name = table.name.toUpperCase();
  const tables = sheet.tables ?? [];
  const prior = tables.findIndex((entry) => entry.name === tablePicker.value);
  if (workbook.sheets.some((other) => (other.tables ?? []).some((entry, index) =>
    entry.name.toUpperCase() === name && (other !== sheet || index !== prior))) ||
      (workbook.namedRanges ?? []).some((entry) => entry.name.toUpperCase() === name)) {
    tableMessage.textContent = "That name already belongs to a table or named range.";
    return;
  }
  if (tables.some((entry, index) => index !== prior && sheetTablesOverlap(entry, table))) {
    tableMessage.textContent = "Choose a range that does not overlap another table.";
    return;
  }
  if (prior < 0 && tables.length >= 32) { tableMessage.textContent = "This sheet already contains 32 tables."; return; }
  recordEdit();
  sheet.tables = [...tables];
  if (prior < 0) sheet.tables.push(table);
  else sheet.tables[prior] = table;
  save();
  refreshValues();
  tableDialog.close();
});
removeTable.addEventListener("click", () => {
  const sheet = currentSheet();
  if (sheet.protection || !tablePicker.value || !sheet.tables) return;
  recordEdit();
  sheet.tables = sheet.tables.filter(({ name }) => name !== tablePicker.value);
  save();
  refreshValues();
  tableDialog.close();
});

const pivotDialog = $("sheet-pivot-dialog");
const pivotForm = $("sheet-pivot-form");
const pivotFields = ["range", "group", "measure", "aggregate"];
const pivotSourcePicker = $("pivot-source-sheet");
let editingPivot = false;
function setPivotSourceOptions(source) {
  const available = workbook.sheets.flatMap((sheet, index) => {
    if (editingPivot && index === workbook.active) return [];
    return [new Option(sheetName(index) + (sheet.hidden ? " (hidden)" : ""), index)];
  });
  pivotSourcePicker.replaceChildren(...available);
  pivotSourcePicker.value = source;
}
$("sheet-pivot").addEventListener("click", () => {
  if (!canChangeStructure()) return;
  if (workbook.sheets.length >= maxSheets) { status("The workbook already contains 12 sheets."); return; }
  editingPivot = false;
  pivotForm.reset();
  $("sheet-pivot-title").textContent = "Create PivotTable";
  setPivotSourceOptions(workbook.active);
  $("pivot-submit").textContent = "Create on new sheet";
  if (selectedRange && selectedRange.firstRow < selectedRange.lastRow && selectedRange.firstColumn < selectedRange.lastColumn) {
    const { firstRow, lastRow, firstColumn, lastColumn } = selectedRange;
    $("pivot-range").value = cellAddress(firstRow, firstColumn) + ":" + cellAddress(lastRow, lastColumn);
    $("pivot-group").value = cellAddress(0, firstColumn)[0];
    $("pivot-measure").value = cellAddress(0, lastColumn)[0];
  }
  $("pivot-status").textContent = "";
  pivotDialog.showModal();
});
$("sheet-pivot-edit").addEventListener("click", () => {
  if (!canChangeStructure()) return;
  const { pivot } = currentSheet();
  if (!pivot) return;
  editingPivot = true;
  $("sheet-pivot-title").textContent = "Edit PivotTable";
  setPivotSourceOptions(pivot.source);
  $("pivot-submit").textContent = "Apply changes";
  $("pivot-status").textContent = "";
  for (const key of pivotFields) $("pivot-" + key).value = pivot[key];
  pivotDialog.showModal();
});
$("pivot-cancel").addEventListener("click", () => pivotDialog.close());
pivotForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!canChangeStructure()) return;
  const pivot = Object.fromEntries(pivotFields.map((key) => [key, $("pivot-" + key).value]));
  pivot.source = Number.parseInt(pivotSourcePicker.value, 10);
  try {
    if (editingPivot) updatePivot(currentSheet(), pivot);
    else {
      const source = workbook.sheets[pivot.source];
      if (!source) throw new Error("Choose an available source worksheet.");
      const result = buildPivot(source.cells, pivot, workbookValues(pivot.source));
      pivot.outputRows = Object.keys(result.cells).length / 2;
      recordEdit();
      const name = uniqueName("Pivot " + workbook.sheets.length);
      workbook.active = workbook.sheets.push({ ...blankSheet(), ...result, pivot, name }) - 1;
    }
    pivotDialog.close();
    save();
    render();
    const issue = pivotSourceIssue(pivot, workbookValues(pivot.source));
    if (issue) status(`This summary exports as static cells. ${issue}`);
  } catch (error) { $("pivot-status").textContent = error.message; }
});
function updatePivot(sheet, pivot) {
  const source = workbook.sheets[pivot?.source];
  if (!source || source === sheet) throw new Error("The source sheet is unavailable.");
  const result = buildPivot(source.cells, pivot, workbookValues(pivot.source));
  if (Object.entries(result.cells).some(([address, value]) => !acceptsValue(sheet, address, value))) {
    throw new Error("Remove the conflicting dropdown validation before updating this PivotTable.");
  }
  const cells = { ...sheet.cells };
  const recordedRows = sheet.pivot?.outputRows;
  const hasFootprint = Number.isInteger(recordedRows) && recordedRows > 0 && recordedRows <= maxRows;
  let footprint = hasFootprint ? recordedRows : 0;
  if (!hasFootprint) {
    while (Object.hasOwn(cells, `A${footprint + 1}`) && Object.hasOwn(cells, `B${footprint + 1}`)) footprint++;
  }
  for (let row = 1; row <= footprint; row++) {
    delete cells[`A${row}`];
    delete cells[`B${row}`];
  }
  const conflict = Object.keys(result.cells).find(address => Object.hasOwn(cells, address));
  if (conflict) {
    throw new Error(`PivotTable output would overwrite ${conflict}. Move or clear that cell before updating.`);
  }
  const annotated = Object.keys(result.cells).find(address =>
    Number(address.slice(1)) > footprint && (sheet.notes?.[address] || sheet.links?.[address]));
  if (annotated) throw new Error(`PivotTable output would cover a note or link in ${annotated}. Move or remove it before updating.`);
  recordEdit();
  Object.assign(sheet, { pivot: { ...pivot, outputRows: Object.keys(result.cells).length / 2 },
    cells: { ...cells, ...result.cells }, rows: Math.max(sheet.rows, result.rows), columns: Math.max(sheet.columns, result.columns) });
}
$("sheet-pivot-refresh").addEventListener("click", () => {
  try {
    const sheet = currentSheet();
    updatePivot(sheet, sheet.pivot);
    save();
    render();
    const issue = pivotSourceIssue(sheet.pivot, workbookValues(sheet.pivot.source));
    status(issue ? `Refreshed as a static export summary. ${issue}` : "PivotTable refreshed.");
  } catch (error) { status(error.message); }
});
$("sheet-pivot-source").addEventListener("click", () => {
  const pivot = currentSheet().pivot;
  const source = workbook.sheets[pivot?.source];
  if (!source || source.hidden) {
    status("The PivotTable source sheet is unavailable or hidden.");
    return;
  }
  workbook.active = pivot.source;
  save();
  render();
  if (!selectGridRange(pivot.range.trim().toUpperCase())) {
    $("sheet-tabs").children[pivot.source]?.focus();
    status(`Source range ${pivot.range} is outside the visible grid.`);
  }
});

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(workbook));
    status("Saved on this device");
  } catch {
    status("Local saving is unavailable. Download Excel to keep the workbook.");
  }
}

function paintRows(valueAt) {
  const sheet = currentSheet();
  const fillAt = conditionalFill(sheet.conditionalRule);
  for (const field of grid.querySelectorAll("input")) {
    const address = field.dataset.cell;
    const row = Number(address.slice(1));
    const table = sheet.tables?.find((entry) => tableContains(entry, address));
    field.toggleAttribute("data-table-header", Boolean(table && row === table.firstRow));
    field.toggleAttribute("data-table-stripe", Boolean(table && (row - table.firstRow) % 2 === 1));
    const note = sheet.notes?.[address];
    field.title = [note && note.author + ": " + note.text, sheet.links?.[address]].filter(Boolean).join("\n");
    field.parentElement.toggleAttribute("data-cell-note", Boolean(note));
    const value = valueAt(address);
    if (document.activeElement !== field) field.value = displayCell(value, sheet.formats?.[address], undefined, workbook.date1904);
    const fill = fillAt(address, value);
    field.toggleAttribute("data-conditional-fill", Boolean(fill));
    if (fill) field.style.setProperty("--conditional-fill", "#" + fill);
    else field.style.removeProperty("--conditional-fill");
    const style = sheet.styles?.[address];
    field.style.fontFamily = style?.font || "";
    field.style.fontSize = style?.size ? `calc(${style.size}pt * var(--sheet-scale, 1))` : "";
    field.style.fontWeight = style?.bold ? "700" : "";
    field.style.fontStyle = style?.italic ? "italic" : "";
    field.style.textDecoration = style?.underline ? "underline" : "";
    field.style.textAlign = style?.align || "";
    field.style.color = style?.color ? "#" + style.color : "";
    field.toggleAttribute("data-cell-fill", Boolean(style?.fill));
    field.toggleAttribute("data-cell-border", Boolean(style?.border));
    if (style?.fill) field.style.setProperty("--cell-fill", "#" + style.fill);
    else field.style.removeProperty("--cell-fill");
  }
}

function refreshValues(valueAt = workbookValues()) {
  const sheet = currentSheet();
  const scale = (sheet.zoomPercent ?? 100) / 100;
  grid.style.setProperty("--sheet-scale", scale);
  rowValueAt = valueAt;
  const hidden = hiddenFilterRows(sheet.filter, valueAt);
  const hiddenRows = new Set(sheet.hiddenRows ?? []);
  $("sheet-unhide-rows").disabled = Boolean(sheet.protection) || !hiddenRows.size;
  const focusedRow = Number(document.activeElement?.dataset.cell?.slice(1)) - 1;
  visibleRows = Array.from({ length: sheet.rows }, (_, index) => index)
    .filter((row) => !hiddenRows.has(row + 1) && (!hidden.has(row + 1) || row === focusedRow));
  const standardHeight = Math.round((matchMedia("(max-width:700px)").matches ? 45 : 31) * scale);
  const heights = new Map();
  for (const [address, style] of Object.entries(sheet.styles ?? {})) {
    if (!style.size) continue;
    const row = Number(address.slice(1)) - 1;
    heights.set(row, Math.max(heights.get(row) ?? standardHeight, Math.ceil((style.size * 1.6 + 9) * scale)));
  }
  rowOffsets = [0];
  for (const row of visibleRows) {
    const customHeight = sheet.rowHeights?.[row + 1];
    rowOffsets.push(rowOffsets.at(-1) + (customHeight ? Math.round(customHeight * scale) : heights.get(row) ?? standardHeight));
  }
  syncRows(true);
  paintRows(valueAt);
  if (grid.tHead) grid.style.setProperty("--sheet-heading-height", grid.tHead.offsetHeight + "px");
  refreshFrozenColumns(sheet);
  $("sheet-filter-clear").disabled = Boolean(sheet.protection) || !sheet.filter;
  refreshSelection(valueAt);
  refreshChart(valueAt);
}

const chartPanel = $("sheet-chart-panel");
const chartForm = $("sheet-chart-form");

function refreshChart(valueAt) {
  const chart = currentSheet().chart;
  $("sheet-chart-remove").disabled = !chart;
  if (chartPanel.hidden) return;
  const values = chart ? chartValues(chart, valueAt) : [];
  const measure = chart && (valueAt(chart.values + chart.first) || chart.values);
  $("sheet-chart-title").textContent = measure ? `Bar chart · ${measure}` : "Bar chart";
  $("sheet-chart-message").textContent = !chart ? "Choose a label column and a numeric column." :
    values.length ? "" : "This range contains no numeric values.";
  const magnitude = Math.max(1, ...values.map(({ value }) => Math.abs(value)));
  const negative = values.some(({ value }) => value < 0);
  const baseline = negative ? 50 : 0;
  $("sheet-chart-values").replaceChildren(...values.map(({ label, value }) => {
    const row = document.createElement("li");
    const name = document.createElement("span");
    const number = document.createElement("span");
    const track = document.createElement("div");
    const bar = document.createElement("div");
    name.textContent = label;
    number.textContent = new Intl.NumberFormat().format(value);
    track.className = "sheet-chart-track";
    track.setAttribute("aria-hidden", "true");
    bar.className = value < 0 ? "sheet-chart-bar negative" : "sheet-chart-bar";
    const width = Math.abs(value / magnitude) * (negative ? 50 : 100);
    bar.style.left = (value < 0 ? baseline - width : baseline) + "%";
    bar.style.width = width + "%";
    track.append(bar);
    row.append(name, number, track);
    return row;
  }));
}

function showChartPanel(open) {
  chartPanel.hidden = !open;
  $("sheet-chart-open").setAttribute("aria-expanded", String(open));
  if (open) {
    showRulePanel(false);
    showNotesPanel(false);
    chartForm.elements.range.value = currentSheet().chart?.range || selectedRange?.label || "";
    refreshChart(workbookValues());
    chartForm.elements.range.focus();
  }
}

$("sheet-chart-open").addEventListener("click", () => showChartPanel(true));
$("sheet-chart-close").addEventListener("click", () => {
  showChartPanel(false);
  $("sheet-chart-open").focus();
});
chartForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const chart = parseChartRange(chartForm.elements.range.value);
  const sheet = currentSheet();
  if (!chart || chart.last > sheet.rows || chart.values.charCodeAt(0) - 64 > sheet.columns) {
    $("sheet-chart-message").textContent = "Choose two adjacent columns and at least one data row below the headers.";
    return;
  }
  recordEdit();
  sheet.chart = chart;
  save();
  refreshChart(workbookValues());
});
$("sheet-chart-remove").addEventListener("click", () => {
  recordEdit();
  currentSheet().chart = null;
  chartForm.elements.range.value = "";
  save();
  refreshChart(workbookValues());
});

const rulePanel = $("sheet-rule-panel");
const ruleForm = $("sheet-rule-form");
function refreshRuleForm() {
  const { range, operator, threshold, color } = ruleForm.elements;
  const rule = currentSheet().conditionalRule;
  range.value = rule?.range || selectedRange?.label || selectedAddress;
  operator.value = rule?.operator || "greaterThan";
  threshold.value = rule?.threshold ?? "";
  color.value = rule?.color || "yellow";
  $("sheet-rule-remove").disabled = !rule;
  $("sheet-rule-status").textContent = "";
}
function showRulePanel(open) {
  rulePanel.hidden = !open;
  $("sheet-rule-open").setAttribute("aria-expanded", String(open));
  if (open) {
    showChartPanel(false);
    showNotesPanel(false);
    refreshRuleForm();
    ruleForm.elements.range.focus();
  }
}
$("sheet-rule-open").addEventListener("click", () => showRulePanel(true));
$("sheet-rule-close").addEventListener("click", () => {
  showRulePanel(false);
  $("sheet-rule-open").focus();
});
ruleForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const { range, operator, threshold, color } = ruleForm.elements;
  const rule = normalizeConditionalRule({ range: range.value, operator: operator.value, threshold: threshold.valueAsNumber, color: color.value });
  const sheet = currentSheet();
  const end = rule?.range.split(":").at(-1);
  if (!end || Number(end.slice(1)) > sheet.rows || end.charCodeAt(0) - 64 > sheet.columns) {
    $("sheet-rule-status").textContent = "Choose a valid range and number within this sheet.";
    return;
  }
  recordEdit();
  sheet.conditionalRule = rule;
  save();
  refreshValues();
  refreshRuleForm();
});
$("sheet-rule-remove").addEventListener("click", () => {
  recordEdit();
  currentSheet().conditionalRule = null;
  save();
  refreshValues();
  refreshRuleForm();
});

const styleDialog = $("sheet-style-dialog");
const styleForm = styleDialog.querySelector("form");
styleForm.elements.font.add(new Option("Default", ""));
for (const font of spreadsheetFonts) styleForm.elements.font.add(new Option(font));
$("sheet-style-open").addEventListener("click", () => {
  const style = currentSheet().styles?.[selectedAddress] ?? {};
  const fields = styleForm.elements;
  $("sheet-style-range").value = selectedRange?.label || selectedAddress;
  for (const key of ["bold", "italic", "underline", "border"]) fields[key].checked = Boolean(style[key]);
  for (const key of ["font", "size", "align"]) fields[key].value = style[key] ?? "";
  fields.color.value = "#" + (style.color ?? "182035");
  fields.useFill.checked = Boolean(style.fill);
  fields.fill.value = "#" + (style.fill ?? "EDE8FF");
  styleDialog.showModal();
});
function applyAppearance(style) {
  recordEdit();
  const sheet = currentSheet();
  sheet.styles ??= {};
  for (const address of selectionAddresses()) {
    if (Object.keys(style).length) sheet.styles[address] = style;
    else delete sheet.styles[address];
  }
  save();
  styleDialog.close();
  refreshValues();
}
styleForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const { bold, italic, underline, border, font, size, align, color, useFill, fill } = styleForm.elements;
  applyAppearance(normalizeCellStyle({
    bold: bold.checked, italic: italic.checked, underline: underline.checked, border: border.checked,
    font: font.value, size: size.valueAsNumber, align: align.value,
    color: color.value.slice(1), fill: useFill.checked ? fill.value.slice(1) : "",
  }));
});
styleForm.querySelector("[data-clear]").addEventListener("click", () => applyAppearance({}));
styleForm.querySelector("[data-close]").addEventListener("click", () => styleDialog.close());

function selectionAddresses() {
  if (!selectedRange) return [selectedAddress];
  const { firstRow, lastRow, firstColumn, lastColumn } = selectedRange;
  const addresses = [];
  for (let row = firstRow; row <= lastRow; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) addresses.push(cellAddress(row, column));
  }
  return addresses;
}

const fillHandle = document.createElement("span");
fillHandle.className = "sheet-fill-handle";
fillHandle.title = "Drag along rows or columns to fill";
fillHandle.setAttribute("aria-hidden", "true");

function refreshSelection(valueAt = workbookValues()) {
  const addresses = selectionAddresses();
  const selected = new Set(addresses);
  for (const field of grid.querySelectorAll("[data-cell]")) {
    field.parentElement.classList.toggle("sheet-range-cell", selected.has(field.dataset.cell));
    field.parentElement.classList.toggle("sheet-active-cell", field.dataset.cell === selectedAddress);
  }
  const corner = selectedRange ? cellAddress(selectedRange.lastRow, selectedRange.lastColumn) : selectedAddress;
  const field = gridField(corner);
  if (!field || cellLocked(currentSheet(), corner)) fillHandle.remove();
  else if (fillHandle.parentElement !== field.parentElement) field.parentElement.append(fillHandle);
  const values = addresses.map(valueAt).filter((value) => value !== "");
  const numbers = values.filter((value) => typeof value === "number" ||
    (typeof value === "string" && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value.trim()))).map(Number).filter(Number.isFinite);
  const sum = numbers.reduce((total, value) => total + value, 0);
  const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 8 });
  const name = sheetName(workbook.active);
  $("sheet-active-name").textContent = currentSheet().protection ? `${name} · Protected` : name;
  $("sheet-selection-statistics").textContent = `Count ${values.length} · Sum ${format.format(sum)} · Average ${numbers.length ? format.format(sum / numbers.length) : "—"}`;
}

const formulaErrorMessages = {
  "#DIV/0!": "Check for a zero divisor or an empty input.",
  "#REF!": "Check for a missing or invalid cell or sheet reference.",
  "#NAME?": "Check the function or named range spelling.",
  "#VALUE!": "Check the types and number of arguments.",
  "#N/A": "Check whether the lookup value exists.",
  "#NUM!": "Check for a number outside the supported range.",
  "#NULL!": "Check the ranges referenced by the formula.",
  "#CYCLE!": "This formula refers to itself through one or more cells.",
};

function refreshFormula() {
  $("sheet-selected").value = selectedRange?.label || selectedAddress;
  $("sheet-freeze-active").disabled = selectedAddress === "A1";
  const expression = currentSheet().cells[selectedAddress] ?? "";
  $("sheet-formula").value = expression;
  const result = expression.startsWith("=") ? workbookValues() : null;
  const error = result?.isError(selectedAddress) ? result(selectedAddress) : "";
  const errorStatus = $("sheet-formula-error");
  errorStatus.hidden = !error;
  errorStatus.textContent = error ? `${selectedAddress} ${error} ${formulaErrorMessages[error] ?? "Check the formula syntax."}` : "";
  const picker = $("sheet-validation-picker");
  const options = currentSheet().validation?.[selectedAddress] || [];
  const sheet = currentSheet();
  const addresses = selectionAddresses();
  const locked = cellLocked(sheet, selectedAddress);
  const anchor = $("sheet-open-cell-link");
  const link = sheet.links?.[selectedAddress];
  anchor.hidden = !link;
  if (link) {
    anchor.href = link;
    anchor.target = link.startsWith("#") ? "_self" : "_blank";
  }
  else anchor.removeAttribute("href");
  $("sheet-cell-link").disabled = locked;
  const selectionLocked = Boolean(sheet.protection) && addresses.some((address) => cellLocked(sheet, address));
  const unlock = $("sheet-unlocked-range");
  unlock.disabled = Boolean(sheet.protection);
  unlock.textContent = addresses.every((address) => sheet.unlockedCells?.[address]) ? "Lock selected cells" : "Unlock selected cells";
  $("sheet-formula").readOnly = locked;
  $("sheet-paste").disabled = locked;
  $("sheet-cut").disabled = selectionLocked;
  $("sheet-clear-cells").disabled = selectionLocked;
  picker.disabled = locked;
  picker.hidden = !options.length;
  picker.replaceChildren(new Option("Choose value", ""), ...options.map((value) => new Option(value)));
  picker.value = options.includes($("sheet-formula").value) ? $("sheet-formula").value : "";
  $("sheet-fill-down").disabled = selectionLocked || !selectedRange || selectedRange.firstRow === selectedRange.lastRow;
  $("sheet-fill-right").disabled = selectionLocked || !selectedRange || selectedRange.firstColumn === selectedRange.lastColumn;
}

function selectRange(first, last) {
  const firstRow = Number(first.slice(1)) - 1;
  const lastRow = Number(last.slice(1)) - 1;
  const firstColumn = first.charCodeAt(0) - 65;
  const lastColumn = last.charCodeAt(0) - 65;
  selectedRange = first === last ? null : {
    firstRow: Math.min(firstRow, lastRow), lastRow: Math.max(firstRow, lastRow),
    firstColumn: Math.min(firstColumn, lastColumn), lastColumn: Math.max(firstColumn, lastColumn),
    label: `${first}:${last}`,
  };
  refreshFormula();
  refreshSelection();
}

function acceptsValue(sheet, address, value) {
  return !value || !sheet.validation?.[address] || sheet.validation[address].includes(value);
}

function cellLocked(sheet, address) {
  return Boolean(sheet.protection) && sheet.unlockedCells?.[address] !== true;
}

function updateCell(address, value, mergeTyping = false) {
  const sheet = currentSheet();
  const { cells } = sheet;
  if (cellLocked(sheet, address)) return;
  if (!acceptsValue(sheet, address, value)) {
    status(`Choose an allowed value for ${address}.`);
    refreshFormula();
    return;
  }
  if ((cells[address] ?? "") === value) return;
  recordEdit(mergeTyping ? address : undefined);
  if (value) cells[address] = value;
  else delete cells[address];
  $("sheet-export").disabled = Object.keys(cells).length === 0;
  refreshValues();
  refreshFormula();
  save();
}

const protectionButton = $("sheet-protection");
const protectionStatus = $("sheet-protection-status");
const workbookProtection = $("workbook-protection");

function workbookNeedsPassword() {
  return workbookProtectionCredentials.some((key) => key.startsWith("workbook") && workbook.protection?.[key]);
}

workbookProtection.addEventListener("click", () => {
  if (workbookNeedsPassword()) return;
  recordEdit();
  const protection = { ...workbook.protection };
  if (structureLocked()) delete protection.lockStructure;
  else protection.lockStructure = true;
  workbook.protection = normalizeWorkbookProtection(protection);
  save();
  render();
  workbookProtection.focus();
});
const protectedCommands = ["sheet-chart-open", "sheet-style-open",
  "sheet-rule-open", "sheet-autosum", "sheet-print-settings", "sheet-validation", "sheet-filter",
  "sheet-sort", "sheet-deduplicate", "sheet-split", "sheet-hide-rows", "sheet-hide-columns", "sheet-row-height", "sheet-column-width"];

function requiresExcelToUnprotect(sheet) {
  return protectionCredentials.some((key) => sheet.protection?.[key]);
}

$("sheet-unlocked-range").addEventListener("click", () => {
  const sheet = currentSheet();
  if (sheet.protection) return;
  const addresses = selectionAddresses();
  sheet.unlockedCells ??= {};
  const unlock = addresses.some((address) => !sheet.unlockedCells[address]);
  recordEdit();
  for (const address of addresses) {
    if (unlock) sheet.unlockedCells[address] = true;
    else delete sheet.unlockedCells[address];
  }
  save();
  refreshFormula();
  status(unlock ? "Selected cells will stay editable when the sheet is protected." : "Selected cells will lock when the sheet is protected.");
});

protectionButton.addEventListener("click", () => {
  const sheet = currentSheet();
  if (requiresExcelToUnprotect(sheet)) return;
  recordEdit();
  sheet.protection = sheet.protection ? null : { objects: true, scenarios: true };
  save();
  render();
  protectionButton.focus();
});

function render() {
  $("workbook-title").value = workbook.name;
  const sheet = currentSheet();
  chartForm.elements.range.value = sheet.chart?.range ?? "";
  selectedRange = null;
  if (!rulePanel.hidden) refreshRuleForm();
  const protectedSheet = Boolean(sheet.protection);
  const externalPassword = requiresExcelToUnprotect(sheet);
  protectionButton.textContent = protectedSheet ? "Unprotect sheet" : "Protect sheet";
  protectionButton.disabled = externalPassword;
  protectionStatus.textContent = externalPassword
    ? "This sheet is password-protected. Use Excel to remove its protection."
    : protectedSheet ? "Sheet protected. Unlocked cells are editable."
      : "Unlock any input cells, then protect the sheet.";
  for (const id of protectedCommands) $(id).disabled = protectedSheet;
  for (const button of document.querySelectorAll("[data-sheet-format]")) button.disabled = protectedSheet;
  if (protectedSheet) {
    showChartPanel(false);
    showRulePanel(false);
  }
  $("sheet-pivot-refresh").disabled = protectedSheet || !sheet.pivot;
  $("sheet-pivot-edit").disabled = protectedSheet || !sheet.pivot;
  $("sheet-pivot-source").disabled = !sheet.pivot;
  $("sheet-table").disabled = protectedSheet;
  if (Number(selectedAddress.slice(1)) > sheet.rows || selectedAddress.charCodeAt(0) - 64 > sheet.columns) selectedAddress = "A1";
  if (sheet.hiddenColumns?.includes(selectedAddress.charCodeAt(0) - 64)) {
    const firstVisible = Array.from({ length: sheet.columns }, (_, index) => index + 1)
      .find((column) => !sheet.hiddenColumns.includes(column));
    if (firstVisible) selectedAddress = String.fromCharCode(64 + firstVisible) + selectedAddress.slice(1);
  }
  const header = document.createElement("thead");
  const heading = header.insertRow();
  heading.append(document.createElement("td"));
  for (let column = 0; column < sheet.columns; column++) {
    const label = document.createElement("th");
    label.scope = "col";
    label.hidden = Boolean(sheet.hiddenColumns?.includes(column + 1));
    label.textContent = String.fromCharCode(65 + column);
    heading.append(label);
  }
  const body = document.createElement("tbody");
  renderedRows.clear();
  grid.replaceChildren(header, body);
  applyGridVisibility(sheet);
  grid.style.setProperty("--sheet-heading-height", header.offsetHeight + "px");
  $("sheet-freeze-row").setAttribute("aria-pressed", String(Boolean(sheet.freezeFirstRow)));
  $("sheet-unhide-columns").disabled = Boolean(sheet.protection) || !sheet.hiddenColumns?.length;
  $("sheet-freeze-column").setAttribute("aria-pressed", String(Boolean(sheet.freezeFirstColumn)));
  $("sheet-unfreeze").disabled = !(sheet.freezeFirstRow || sheet.freezeFirstColumn || sheet.frozenRows || sheet.frozenColumns);
  const zoom = $("sheet-zoom");
  zoom.querySelector("[data-custom]")?.remove();
  const percent = sheet.zoomPercent ?? 100;
  if (![...zoom.options].some((option) => Number(option.value) === percent)) {
    const custom = new Option(percent + "%", String(percent));
    custom.dataset.custom = "";
    zoom.add(custom);
  }
  zoom.value = String(percent);
  refreshValues();
  refreshFormula();
  renderSheetTabs(sheet);
  if (!notesPanel.hidden) renderNotes();
}

function frozenColumnCount(sheet) {
  return sheet.frozenColumns ?? Number(Boolean(sheet.freezeFirstColumn));
}

function frozenRowCount(sheet) {
  const requested = sheet.frozenRows ?? Number(Boolean(sheet.freezeFirstRow));
  const viewportHeight = parseFloat(getComputedStyle(gridViewport).maxHeight) || gridViewport.clientHeight;
  const available = viewportHeight - grid.tHead.offsetHeight - 44;
  const firstOverflow = visibleRows.findIndex((row, index) => row >= requested || rowOffsets[index + 1] > available);
  return firstOverflow < 0 ? requested : Math.min(requested, visibleRows[firstOverflow]);
}

function markFrozenColumn(cell, column) {
  const pinned = column < displayedFrozenColumns && !cell.hidden;
  cell.toggleAttribute("data-frozen-column", pinned);
  if (pinned) cell.style.setProperty("--sheet-frozen-left", `var(--sheet-frozen-left-${column + 1})`);
}

function refreshFrozenColumns(sheet) {
  const heading = grid.tHead.rows[0];
  const firstRow = grid.tBodies[0].querySelector("tr:not([data-row-spacer])");
  const cells = firstRow?.cells ?? heading.cells;
  const available = gridViewport.clientWidth - 44;
  displayedFrozenColumns = 0;
  frozenColumnWidth = cells[0].offsetWidth;
  for (let col = 1; col < cells.length && col <= frozenColumnCount(sheet); col++) {
    const width = cells[col].offsetWidth;
    if (frozenColumnWidth + width > available) break;
    grid.style.setProperty(`--sheet-frozen-left-${col}`, `${frozenColumnWidth}px`);
    frozenColumnWidth += width;
    displayedFrozenColumns = col;
  }
  heading.cells[0].toggleAttribute("data-frozen-corner", displayedFrozenColumns > 0);
  for (const row of [heading, ...renderedRows.values()]) {
    for (let col = 1; col < row.cells.length; col++) markFrozenColumn(row.cells[col], col - 1);
  }
}

function createGridRow(row, sheet) {
  const line = document.createElement("tr");
  const label = document.createElement("th");
  label.scope = "row";
  label.textContent = row + 1;
  line.append(label);
  for (let column = 0; column < sheet.columns; column++) {
    const cell = line.insertCell();
    cell.hidden = Boolean(sheet.hiddenColumns?.includes(column + 1));
    markFrozenColumn(cell, column);
    const field = document.createElement("input");
    const address = cellAddress(row, column);
    field.dataset.cell = address;
    if (sheet.columnWidths?.[column + 1]) field.style.setProperty("--sheet-column-width", sheet.columnWidths[column + 1] + "px");
    field.setAttribute("aria-label", address);
    field.maxLength = maxCellLength;
    field.readOnly = cellLocked(sheet, address);
    field.autocomplete = "off";
    field.spellcheck = false;
    cell.append(field);
  }
  return line;
}

function syncRows(force = false) {
  const sheet = currentSheet();
  const body = grid.tBodies[0];
  const overscan = 220;
  const top = Math.max(0, gridViewport.scrollTop - overscan);
  const bottom = gridViewport.scrollTop + gridViewport.clientHeight + overscan;
  const focusedRow = Number(document.activeElement?.dataset.cell?.slice(1)) - 1;
  const selectedRow = Number(selectedAddress.slice(1)) - 1;
  const frozenRows = frozenRowCount(sheet);
  const needed = new Set();
  for (const [index, row] of visibleRows.entries()) {
    if (rowOffsets[index + 1] >= top && rowOffsets[index] <= bottom ||
        row === focusedRow || row === selectedRow || row < frozenRows) needed.add(row);
  }
  if (!force && needed.size === renderedRows.size && [...needed].every((row) => renderedRows.has(row))) return false;
  for (const [row, element] of renderedRows) {
    if (needed.has(row)) continue;
    element.remove();
    renderedRows.delete(row);
  }
  for (const spacer of body.querySelectorAll("[data-row-spacer]")) spacer.remove();
  let cursor = body.firstElementChild;
  let position = 0;
  function spacer(height) {
    if (!height) return;
    const element = document.createElement("tr");
    element.dataset.rowSpacer = "";
    element.setAttribute("aria-hidden", "true");
    const cell = element.insertCell();
    cell.colSpan = sheet.columns - (sheet.hiddenColumns?.length ?? 0) + 1;
    cell.style.height = `${height}px`;
    body.insertBefore(element, cursor);
  }
  for (const [index, row] of visibleRows.entries()) {
    if (!needed.has(row)) continue;
    spacer(rowOffsets[index] - position);
    let element = renderedRows.get(row);
    if (!element) {
      element = createGridRow(row, sheet);
      renderedRows.set(row, element);
      body.insertBefore(element, cursor);
    } else {
      cursor = element.nextElementSibling;
    }
    element.style.setProperty("--sheet-row-height", `${rowOffsets[index + 1] - rowOffsets[index] - 1}px`);
    element.toggleAttribute("data-frozen-row", row < frozenRows);
    if (row < frozenRows) element.style.setProperty("--sheet-frozen-top", `calc(var(--sheet-heading-height) + ${rowOffsets[index]}px)`);
    element.setAttribute("aria-rowindex", row + 2);
    position = rowOffsets[index + 1];
  }
  spacer(rowOffsets.at(-1) - position);
  grid.setAttribute("aria-rowcount", sheet.rows + 1);
  return true;
}

function repaintWindow() {
  if (!syncRows()) return;
  paintRows(rowValueAt);
  refreshSelection(rowValueAt);
}

function scheduleGridRepaint() {
  if (pendingGridFrame) return;
  pendingGridFrame = requestAnimationFrame(() => {
    pendingGridFrame = undefined;
    repaintWindow();
  });
}

gridViewport.addEventListener("scroll", scheduleGridRepaint);
new ResizeObserver(scheduleGridRepaint).observe(gridViewport);
window.addEventListener("resize", () => refreshValues());

function gridField(address) {
  return grid.querySelector(`[data-cell="${address}"]`);
}

function revealField(address) {
  if (currentSheet().hiddenColumns?.includes(address.charCodeAt(0) - 64)) return null;
  const row = Number(address.slice(1)) - 1;
  const index = visibleRows.indexOf(row);
  if (index < 0) return null;
  const top = rowOffsets[index];
  const bottom = rowOffsets[index + 1];
  const usableHeight = gridViewport.clientHeight - grid.tHead.offsetHeight;
  const frozenRows = frozenRowCount(currentSheet());
  if (row >= frozenRows) {
    const firstScrollable = visibleRows.findIndex(visibleRow => visibleRow >= frozenRows);
    const frozenHeight = rowOffsets[firstScrollable] ?? 0;
    if (top < gridViewport.scrollTop + frozenHeight) gridViewport.scrollTop = top - frozenHeight;
    else if (bottom > gridViewport.scrollTop + usableHeight) gridViewport.scrollTop = bottom - usableHeight;
  }
  if (!gridField(address)) repaintWindow();
  const field = gridField(address);
  if (field && address.charCodeAt(0) - 65 >= displayedFrozenColumns) {
    const viewport = gridViewport.getBoundingClientRect();
    const left = viewport.left + gridViewport.clientLeft + frozenColumnWidth;
    const right = viewport.left + gridViewport.clientLeft + gridViewport.clientWidth;
    const cell = field.getBoundingClientRect();
    if (cell.left < left || cell.width > right - left) gridViewport.scrollLeft += cell.left - left;
    else if (cell.right > right) gridViewport.scrollLeft += cell.right - right;
  }
  return field;
}

function renderSheetTabs(sheet) {
  const protectedSheet = Boolean(sheet.protection);
  $("sheet-tabs").replaceChildren(...workbook.sheets.map((_sheet, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button-outline";
    button.textContent = sheetName(index);
    button.hidden = Boolean(_sheet.hidden);
    button.setAttribute("aria-pressed", String(index === workbook.active));
    button.addEventListener("click", () => { workbook.active = index; save(); render(); $("sheet-tabs").children[index].focus(); });
    return button;
  }));
  const lockedStructure = structureLocked();
  workbookProtection.textContent = lockedStructure ? "Unprotect workbook structure" : "Protect workbook structure";
  workbookProtection.disabled = workbookNeedsPassword();
  $("workbook-protection-status").textContent = workbookNeedsPassword()
    ? "Use Excel to change this workbook’s password protection."
    : lockedStructure ? "Sheet names, order, and visibility are locked." : "";
  for (const id of ["sheet-manage", "sheet-pivot", "sheet-open", "sheet-open-preview", "workbook-open"]) {
    $(id).disabled = lockedStructure;
  }
  $("sheet-add").disabled = lockedStructure || workbook.sheets.length >= maxSheets;
  $("sheet-add-row").disabled = protectedSheet || sheet.rows >= maxRows;
  $("sheet-add-column").disabled = protectedSheet || sheet.columns >= maxColumns;
  $("sheet-export").disabled = Object.keys(sheet.cells).length === 0;
}

grid.addEventListener("focusin", (event) => {
  if (!event.target.dataset.cell) return;
  selectedAddress = event.target.dataset.cell;
  selectedRange = null;
  cellCaretMode = false;
  event.target.value = currentSheet().cells[selectedAddress] ?? "";
  refreshFormula();
  refreshSelection();
});
grid.addEventListener("mousedown", (event) => {
  const address = event.target.dataset.cell;
  if (!address || event.button !== 0 || !event.shiftKey) return;
  event.preventDefault();
  const anchor = grid.querySelector(`[data-cell="${selectedAddress}"]`);
  if (!anchor || anchor.closest("tr").hidden) return;
  anchor.focus({ preventScroll: true });
  selectRange(selectedAddress, address);
});
grid.addEventListener("focusout", () => {
  editingAddress = undefined;
  cellCaretMode = false;
  setTimeout(refreshValues, 0);
});
grid.addEventListener("input", (event) => {
  const address = event.target.dataset.cell;
  if (!address) return;
  selectedAddress = address;
  cellCaretMode = true;
  if (!currentSheet().validation?.[address]) updateCell(address, event.target.value, true);
});
grid.addEventListener("dblclick", (event) => {
  if (event.target.dataset.cell) cellCaretMode = true;
});
grid.addEventListener("change", (event) => {
  const address = event.target.dataset.cell;
  if (currentSheet().validation?.[address]) updateCell(address, event.target.value);
});
$("sheet-validation-picker").addEventListener("change", (event) => updateCell(selectedAddress, event.target.value));

const notesPanel = $("sheet-notes-panel");
const notesOpen = $("sheet-notes-open");
const notesList = $("sheet-notes-list");
const notesMessage = $("sheet-notes-message");

function renderNotes() {
  const entries = workbook.sheets.flatMap((sheet, index) => sheet.hidden ? [] :
    Object.entries(sheet.notes ?? {}).sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)) || a.localeCompare(b))
      .map(([address, note]) => ({ index, address, note })));
  notesMessage.textContent = entries.length ? "" : "No notes on visible sheets.";
  const items = document.createDocumentFragment();
  for (const { index, address, note } of entries) {
    const item = document.createElement("li");
    const jump = document.createElement("button");
    const text = document.createElement("p");
    jump.type = "button";
    jump.className = "button button-outline";
    jump.textContent = `${sheetName(index)} · ${address}`;
    text.textContent = note.text;
    jump.addEventListener("click", () => {
      if (index !== workbook.active) {
        workbook.active = index;
        save();
        render();
      }
      const field = revealField(address);
      if (!field) {
        notesMessage.textContent = "Clear the worksheet filter to show this cell.";
        return;
      }
      notesMessage.textContent = "";
      selectedAddress = address;
      field.focus();
      selectRange(address, address);
    });
    item.append(jump, text);
    items.append(item);
  }
  notesList.replaceChildren(items);
}

function showNotesPanel(open) {
  notesPanel.hidden = !open;
  notesOpen.setAttribute("aria-expanded", String(open));
  if (open) {
    showChartPanel(false);
    showRulePanel(false);
    renderNotes();
    $("sheet-notes-close").focus();
  }
}
notesOpen.addEventListener("click", () => showNotesPanel(true));
$("sheet-notes-close").addEventListener("click", () => {
  showNotesPanel(false);
  notesOpen.focus();
});

const noteDialog = $("sheet-note-dialog");
const noteForm = noteDialog.querySelector("form");
const noteInput = noteForm.elements.note;
const removeNoteButton = $("sheet-remove-note");
let noteSelection;
$("sheet-cell-note").addEventListener("click", () => {
  const sheet = currentSheet();
  const address = selectedAddress;
  noteSelection = { sheet, address };
  $("sheet-note-address").value = address;
  noteInput.value = sheet.notes?.[address]?.text ?? "";
  noteInput.readOnly = cellLocked(sheet, address);
  removeNoteButton.disabled = noteInput.readOnly || !noteInput.value;
  noteForm.querySelector("[type=submit]").disabled = noteInput.readOnly;
  noteDialog.showModal();
});
function saveCellNote(text) {
  const { sheet, address } = noteSelection;
  if (sheet !== currentSheet() || cellLocked(sheet, address)) return;
  const current = sheet.notes?.[address];
  const note = normalizeCellNote({ text, author: current?.author });
  if (note?.text !== current?.text) {
    recordEdit();
    const notes = sheet.notes ??= {};
    if (note) notes[address] = note;
    else delete notes[address];
    save();
    refreshValues();
    if (!notesPanel.hidden) renderNotes();
  }
  noteDialog.close();
}
noteDialog.querySelector("[data-close]").addEventListener("click", () => noteDialog.close());
removeNoteButton.addEventListener("click", () => saveCellNote(""));
noteForm.addEventListener("submit", event => {
  event.preventDefault();
  saveCellNote(noteInput.value);
});

const linkDialog = $("sheet-link-dialog");
const linkForm = linkDialog.querySelector("form");
const linkStatus = linkForm.querySelector("[role=status]");
const removeLink = $("sheet-remove-link");
let linkSelection;
$("sheet-cell-link").addEventListener("click", () => {
  const sheet = currentSheet();
  const address = selectedAddress;
  if (cellLocked(sheet, address)) return;
  linkSelection = { sheet, address };
  $("sheet-link-address").value = address;
  linkForm.elements.url.value = sheet.links?.[address] ?? "";
  removeLink.disabled = !linkForm.elements.url.value;
  linkStatus.textContent = "";
  linkDialog.showModal();
});
function saveCellLink(url) {
  const { sheet, address } = linkSelection;
  if (sheet !== currentSheet() || cellLocked(sheet, address)) {
    linkDialog.close();
    return;
  }
  recordEdit();
  const links = sheet.links ??= {};
  if (url) links[address] = url;
  else delete links[address];
  save();
  linkDialog.close();
  refreshValues();
  refreshFormula();
}
linkDialog.querySelector("[data-close]").addEventListener("click", () => linkDialog.close());
removeLink.addEventListener("click", () => saveCellLink(""));
$("sheet-open-cell-link").addEventListener("click", (event) => {
  const link = currentSheet().links?.[selectedAddress];
  if (!link?.startsWith("#")) return;
  event.preventDefault();
  const { index, target } = linkedWorksheet(link);
  const sheet = workbook.sheets[index];
  if (!sheet) {
    status("The linked worksheet or defined name no longer exists.");
    return;
  }
  if (sheet.hidden) {
    status(`Show the worksheet "${sheetName(index)}" before opening this link.`);
    return;
  }
  const [address, last = address] = target.range.split(":");
  if (sheet.hiddenRows?.includes(Number(address.slice(1))) || sheet.hiddenColumns?.includes(address.charCodeAt(0) - 64)) {
    status(`The linked cell ${address} is in a hidden row or column. Unhide it to open this link.`);
    return;
  }
  if (sheet.filter && hiddenFilterRows(sheet.filter, workbookValues(index)).has(Number(address.slice(1)))) {
    status(`The linked cell ${address} is hidden by a filter. Change the filter to open this link.`);
    return;
  }
  expandNamedSheet(workbook.sheets, target);
  workbook.active = index;
  selectedRange = null;
  selectedAddress = address;
  save();
  render();
  const field = revealField(address);
  if (field) {
    field.focus();
    selectRange(address, last);
  }
});
linkForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const url = normalizeCellLink(linkForm.elements.url.value);
  if (!url) {
    linkStatus.textContent = "Enter a web address, a cell such as #Sheet 2!A1, or a defined name such as #Sales.";
    return;
  }
  if (url.startsWith("#") && linkedWorksheet(url).index < 0) {
    linkStatus.textContent = "Choose a worksheet or defined name in this workbook.";
    return;
  }
  saveCellLink(url);
});

const validationDialog = $("sheet-validation-dialog");
const validationForm = validationDialog.querySelector("form");
const validationStatus = validationForm.querySelector("[role=status]");
$("sheet-validation").addEventListener("click", () => {
  $("sheet-validation-range").value = selectedRange?.label || selectedAddress;
  validationForm.elements.options.value = currentSheet().validation?.[selectedAddress]?.join("\n") ?? "";
  validationStatus.textContent = "";
  validationDialog.showModal();
});

const filterDialog = $("sheet-filter-dialog");
const filterForm = filterDialog.querySelector("form");
const filterStatus = filterForm.querySelector("[role=status]");
const sortDialog = $("sheet-sort-dialog");
const sortForm = sortDialog.querySelector("form");
let deduplicate = false;
function openRecordTool(removeDuplicates) {
  deduplicate = removeDuplicates;
  $("sheet-sort-title").textContent = deduplicate ? "Remove duplicate records" : "Sort records";
  sortForm.querySelector("[type=submit]").textContent = deduplicate ? "Remove duplicate rows" : "Sort data rows";
  sortForm.querySelector("[data-sort-options]").hidden = deduplicate;
  sortForm.elements.column.disabled = deduplicate;
  sortForm.querySelector("[data-deduplicate-options]").hidden = !deduplicate;
  sortForm.elements.keyColumns.disabled = !deduplicate;
  sortForm.elements.keyColumns.value = "";
  sortForm.elements.keepBlankKeys.disabled = !deduplicate;
  sortForm.elements.keepBlankKeys.checked = false;
  const sheet = currentSheet();
  sortForm.elements.range.value = selectedRange?.label || `A1:${cellAddress(sheet.rows - 1, sheet.columns - 1)}`;
  sortForm.elements.column.value = selectedAddress[0];
  sortForm.querySelector("[role=status]").textContent = "";
  sortDialog.showModal();
}
$("sheet-sort").addEventListener("click", () => openRecordTool(false));
$("sheet-deduplicate").addEventListener("click", () => openRecordTool(true));
sortDialog.querySelector("[data-close]").addEventListener("click", () => sortDialog.close());
sortForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const { range, column, direction } = sortForm.elements;
  try {
    const sheet = currentSheet();
    const valueAt = workbookValues();
    let result;
    let message = "";
    if (deduplicate) {
      const { keyColumns, keepBlankKeys } = sortForm.elements;
      const { duplicates, records } = removeDuplicateRecords(sheet, range.value, valueAt, keyColumns.value,
        { keepBlankKeys: keepBlankKeys.checked });
      if (!duplicates) {
        sortForm.querySelector("[role=status]").textContent = "No duplicate records in this range.";
        return;
      }
      result = records;
      message = `${duplicates} duplicate ${duplicates === 1 ? "record" : "records"} removed.`;
    } else result = sortSheetRange(sheet, { range: range.value, column: column.value, direction: direction.value }, valueAt);
    recordEdit();
    Object.assign(sheet, result);
    save();
    sortDialog.close();
    refreshValues();
    refreshFormula();
    if (!notesPanel.hidden) renderNotes();
    if (message) status(message);
  } catch (error) { sortForm.querySelector("[role=status]").textContent = error.message; }
});
const splitDialog = $("sheet-split-dialog");
const splitForm = splitDialog.querySelector("form");
$("sheet-split").addEventListener("click", () => {
  splitForm.elements.range.value = selectedRange?.label || selectedAddress;
  splitForm.querySelector("[role=status]").textContent = "";
  splitDialog.showModal();
});
splitForm.querySelector("[data-close]").addEventListener("click", () => splitDialog.close());
splitForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const { range, delimiter } = splitForm.elements;
  try {
    const changes = splitColumnText(currentSheet(), range.value, delimiter.value === "tab" ? "\t" : delimiter.value);
    if (!changes.length) throw new Error("No matching separators in the selected text.");
    applyCellChanges(changes);
    splitDialog.close();
    render();
  } catch (error) { splitForm.querySelector("[role=status]").textContent = error.message; }
});
$("sheet-filter").addEventListener("click", () => {
  const sheet = currentSheet();
  const filter = sheet.filter;
  filterForm.elements.range.value = filter?.range || selectedRange?.label || `A1:${cellAddress(sheet.rows - 1, sheet.columns - 1)}`;
  filterForm.elements.column.value = filter?.column || selectedAddress[0];
  filterForm.elements.value.value = filter?.value ?? "";
  filterStatus.textContent = "";
  filterDialog.showModal();
});
filterDialog.querySelector("[data-close]").addEventListener("click", () => filterDialog.close());
filterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const { range, column, value } = filterForm.elements;
  const filter = parseSheetFilter({ range: range.value, column: column.value, value: value.value });
  const end = filter?.range.split(":")[1];
  const sheet = currentSheet();
  if (!end || Number(end.slice(1)) > sheet.rows || end.charCodeAt(0) - 64 > sheet.columns) {
    filterStatus.textContent = "Choose a header row, data rows and a filter column within this sheet.";
    return;
  }
  recordEdit();
  sheet.filter = filter;
  save();
  filterDialog.close();
  refreshValues();
});
$("sheet-filter-clear").addEventListener("click", () => {
  recordEdit();
  currentSheet().filter = null;
  save();
  refreshValues();
});
validationDialog.querySelector("[data-close]").addEventListener("click", () => validationDialog.close());
validationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const values = validationForm.elements.options.value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  const allowed = validationOptions(values);
  if (values.length && !allowed.length) {
    validationStatus.textContent = "Use short values without commas, quotation marks, or formula prefixes.";
    return;
  }
  const sheet = currentSheet();
  const addresses = selectionAddresses();
  const invalid = addresses.find((address) => allowed.length && sheet.cells[address] && !allowed.includes(sheet.cells[address]));
  if (invalid) {
    validationStatus.textContent = `Include the existing value in ${invalid} or change that cell first.`;
    return;
  }
  recordEdit();
  sheet.validation ??= {};
  for (const address of addresses) {
    if (allowed.length) sheet.validation[address] = allowed;
    else delete sheet.validation[address];
  }
  save();
  validationDialog.close();
  refreshFormula();
});
function applyCellChanges(entries) {
  const sheet = currentSheet();
  const changes = entries.filter(([address, value]) => (sheet.cells[address] ?? "") !== value);
  const locked = changes.find(([address]) => cellLocked(sheet, address));
  if (locked) throw new Error(`Cell ${locked[0]} is locked.`);
  const invalid = changes.find(([address, value]) => !acceptsValue(sheet, address, value));
  if (invalid) throw new Error(`Choose an allowed value for ${invalid[0]}.`);
  if (!changes.length) return;
  recordEdit();
  for (const [address, value] of changes) {
    sheet.rows = Math.max(sheet.rows, Number(address.slice(1)));
    sheet.columns = Math.max(sheet.columns, address.charCodeAt(0) - 64);
    if (value) sheet.cells[address] = value;
    else delete sheet.cells[address];
  }
  save();
}

let copiedCells;
function pasteCells(address, text, { transpose = false, skipBlanks = false, valuesOnly = false, onError = status } = {}) {
  if (!text) return false;
  try {
    if (text.length > 1024 * 1024) throw new Error("Paste up to 1 MB of tabular text.");
    const normalizedText = text.replace(/\r\n/g, "\n");
    const copied = valuesOnly && copiedCells?.text === normalizedText;
    const rows = copied ? copiedCells.rows : /[\t\n\r]/.test(text) ? parseCsv(text, "\t") : [[text]];
    if (rows.some((fields) => fields.some((value) => value.length > maxCellLength))) throw new Error("A pasted cell exceeds the text limit.");
    const row = Number(address.slice(1)) - 1;
    const column = address.charCodeAt(0) - 65;
    const width = rows.reduce((largest, fields) => Math.max(largest, fields.length), 0);
    if (row + (transpose ? width : rows.length) > maxRows || column + (transpose ? rows.length : width) > maxColumns) {
      throw new Error("The pasted range exceeds the workbook grid.");
    }
    applyCellChanges(rows.flatMap((fields, offset) => fields.flatMap((value, index) => {
      if (skipBlanks && value === "") return [];
      const destination = cellAddress(row + (transpose ? index : offset), column + (transpose ? offset : index));
      return [[destination, valuesOnly && !copied && /^[=']/.test(value) ? "'" + value : value]];
    })));
    render();
    return true;
  } catch (error) { onError(error.message); return false; }
}
grid.addEventListener("paste", (event) => {
  const address = event.target.dataset.cell;
  const text = event.clipboardData?.getData("text/plain");
  if (!address || !text || !/[\t\n\r]/.test(text)) return;
  event.preventDefault();
  if (pasteCells(address, text)) revealField(address)?.focus();
});

async function copySelection(cut) {
  const sheet = currentSheet();
  const addresses = selectionAddresses();
  if (cut && addresses.some((address) => cellLocked(sheet, address))) return;
  const values = addresses.map((address) => sheet.cells[address] ?? "");
  const valueAt = workbookValues();
  const columns = selectedRange ? selectedRange.lastColumn - selectedRange.firstColumn + 1 : 1;
  const rows = [];
  const quote = (value) => /["\t\r\n]/.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value;
  for (let index = 0; index < values.length; index += columns) {
    rows.push(values.slice(index, index + columns).map(quote).join("\t"));
  }
  const text = values.length === 1 && !/[\t\r\n]/.test(values[0]) ? values[0] : rows.join("\r\n");
  const copiedRows = [];
  for (let index = 0; index < values.length; index += columns) {
    copiedRows.push(values.slice(index, index + columns).map((value, offset) => {
      if (!value.startsWith("=")) return value;
      const calculated = String(valueAt(addresses[index + offset]));
      return /^[=']/.test(calculated) ? "'" + calculated : calculated;
    }));
  }
  try { await navigator.clipboard.writeText(text); }
  catch { status("Clipboard access is unavailable in this browser."); return; }
  copiedCells = { text: text.replace(/\r\n/g, "\n"), rows: copiedRows };
  if (cut && (sheet !== currentSheet() || addresses.some((address, index) =>
    cellLocked(sheet, address) || (sheet.cells[address] ?? "") !== values[index]))) {
    status("Copied. The selection changed before it could be cut.");
    return;
  }
  if (cut) clearSelection(addresses);
  status(cut ? "Cut to clipboard." : "Copied to clipboard.");
}
$("sheet-copy").addEventListener("click", () => void copySelection(false));
$("sheet-cut").addEventListener("click", () => void copySelection(true));
$("sheet-paste").addEventListener("click", async () => {
  const sheet = currentSheet();
  const address = selectedAddress;
  try {
    const text = await navigator.clipboard.readText();
    if (currentSheet() === sheet && selectedAddress === address && pasteCells(address, text)) revealField(address)?.focus();
  } catch { status("Select a cell and use your browser’s Paste shortcut."); }
});

const pasteSpecial = $("sheet-paste-special-dialog");
const pasteForm = pasteSpecial.querySelector("form");
const pasteMessage = pasteSpecial.querySelector("[role=status]");
$("sheet-paste-special").addEventListener("click", () => {
  pasteForm.reset();
  pasteMessage.textContent = "";
  pasteSpecial.showModal();
  pasteForm.elements.data.focus();
});
pasteSpecial.querySelector("[data-close]").addEventListener("click", () => pasteSpecial.close());
pasteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const { data, mode, transpose, skipBlanks } = pasteForm.elements;
  const address = selectedAddress;
  if (!pasteCells(address, data.value, {
    transpose: transpose.checked, skipBlanks: skipBlanks.checked, valuesOnly: mode.value === "values",
    onError: (message) => { pasteMessage.textContent = message; },
  })) return;
  pasteSpecial.close();
  revealField(address)?.focus();
});

function clearSelection(addresses = selectionAddresses()) {
  if (addresses.some((address) => cellLocked(currentSheet(), address))) return;
  applyCellChanges(addresses.map((address) => [address, ""]));
  $("sheet-export").disabled = Object.keys(currentSheet().cells).length === 0;
  refreshValues();
  refreshFormula();
}
$("sheet-clear-cells").addEventListener("click", () => clearSelection());

function fillSelection(vertical, sourceSize = 1, sourceStart) {
  if (!selectedRange) return;
  const { firstRow, lastRow, firstColumn, lastColumn } = selectedRange;
  const start = sourceStart ?? (vertical ? firstRow : firstColumn);
  const cells = currentSheet().cells;
  const changes = [];
  for (let row = firstRow; row <= lastRow; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      const offset = Math.floor(((vertical ? row : column) - start) / sourceSize) * sourceSize;
      const rowDelta = vertical ? offset : 0;
      const columnDelta = vertical ? 0 : offset;
      if (!rowDelta && !columnDelta) continue;
      const source = cells[cellAddress(row - rowDelta, column - columnDelta)] ?? "";
      changes.push([cellAddress(row, column), shiftCellFormula(source, rowDelta, columnDelta)]);
    }
  }
  try {
    applyCellChanges(changes);
    $("sheet-export").disabled = Object.keys(cells).length === 0;
    refreshValues();
    refreshFormula();
  } catch (error) { status(error.message); }
}
$("sheet-fill-down").addEventListener("click", () => fillSelection(true));
$("sheet-fill-right").addEventListener("click", () => fillSelection(false));
let fillOrigin;
fillHandle.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  fillOrigin = { address: selectedAddress, range: selectedRange, sheet: currentSheet() };
  fillHandle.setPointerCapture(event.pointerId);
});
fillHandle.addEventListener("lostpointercapture", () => { fillOrigin = undefined; });
fillHandle.addEventListener("pointerup", (event) => {
  if (!fillOrigin || fillOrigin.address !== selectedAddress || fillOrigin.range !== selectedRange || fillOrigin.sheet !== currentSheet()) return;
  const field = document.elementFromPoint(event.clientX, event.clientY)?.closest("td")?.querySelector("[data-cell]");
  if (!field || !grid.contains(field)) return;
  const end = field.dataset.cell;
  const originRow = Number(fillOrigin.address.slice(1)) - 1;
  const originColumn = fillOrigin.address.charCodeAt(0) - 65;
  const { firstRow = originRow, lastRow = originRow, firstColumn = originColumn, lastColumn = originColumn } = fillOrigin.range ?? {};
  const row = Number(end.slice(1)) - 1;
  const column = end.charCodeAt(0) - 65;
  const vertical = (row < firstRow || row > lastRow) && column >= firstColumn && column <= lastColumn;
  const horizontal = (column < firstColumn || column > lastColumn) && row >= firstRow && row <= lastRow;
  if (!vertical && !horizontal) return;
  selectRange(
    cellAddress(vertical ? Math.min(firstRow, row) : firstRow, horizontal ? Math.min(firstColumn, column) : firstColumn),
    cellAddress(vertical ? Math.max(lastRow, row) : lastRow, horizontal ? Math.max(lastColumn, column) : lastColumn),
  );
  fillSelection(vertical, vertical ? lastRow - firstRow + 1 : lastColumn - firstColumn + 1, vertical ? firstRow : firstColumn);
});
$("sheet-formula").addEventListener("change", (event) => updateCell(selectedAddress, event.target.value));
$("sheet-selected").addEventListener("keydown", (event) => {
  if (event.key === "Escape") { refreshFormula(); return; }
  if (event.key !== "Enter" || event.isComposing) return;
  event.preventDefault();
  const name = event.currentTarget;
  const query = name.value.trim().toUpperCase();
  const named = workbook.namedRanges?.find((entry) => entry.name.toUpperCase() === query);
  if (named) {
    const index = workbook.sheets.findIndex((sheet, position) => !sheet.hidden && sheetName(position).toUpperCase() === named.sheet.toUpperCase());
    if (index < 0) { status("Show the named range's worksheet first."); return; }
    if (index !== workbook.active) {
      workbook.active = index;
      save();
      render();
    }
  }
  if (!selectGridRange(named?.range ?? query)) status("Enter a visible cell, range, or named range.");
});

function selectGridRange(label) {
  const [first, last = first, extra] = label.split(":");
  const sheet = currentSheet();
  const valid = (address) => validAddress.test(address) && Number(address.slice(1)) <= sheet.rows &&
    address.charCodeAt(0) - 65 < sheet.columns;
  if (extra !== undefined || !valid(first) || !valid(last) || !visibleRows.includes(Number(first.slice(1)) - 1) ||
      sheet.hiddenColumns?.includes(first.charCodeAt(0) - 64)) {
    return false;
  }
  selectedAddress = first;
  cellCaretMode = false;
  revealField(first)?.focus();
  selectRange(first, last);
  return true;
}

const namesDialog = $("sheet-names-dialog");
const namesForm = namesDialog.querySelector("form");
const namesStatus = namesDialog.querySelector("[role=status]");
const { saved: namePicker, rangeName, worksheet: namedSheet, range: namedCells } = namesForm.elements;
const removeName = namesForm.querySelector("[data-remove]");
function expandNamedSheet(sheets, entry) {
  const sheet = sheets.find((item, index) => (item.name || `Sheet ${index + 1}`).toUpperCase() === entry.sheet.toUpperCase());
  if (!sheet) return false;
  const last = entry.range.split(":").at(-1);
  const rows = Math.max(sheet.rows, Number(last.slice(1)));
  const columns = Math.max(sheet.columns, last.charCodeAt(0) - 64);
  const expanded = rows !== sheet.rows || columns !== sheet.columns;
  Object.assign(sheet, { rows, columns });
  return expanded;
}
function renderNames(selected = "") {
  const ranges = workbook.namedRanges ?? [];
  if (tableNamesOn(workbook.sheets).includes(entry.name.toUpperCase())) {
    namesStatus.textContent = "That name already belongs to a worksheet table.";
    return;
  }
  namePicker.replaceChildren(new Option("New named range", ""), ...ranges.map((entry) => new Option(entry.name)));
  namePicker.value = selected;
  const entry = ranges.find(({ name }) => name === selected);
  rangeName.value = entry?.name ?? "";
  rangeName.readOnly = Boolean(entry);
  namedSheet.value = entry?.sheet ?? sheetName(workbook.active);
  namedCells.value = entry?.range ?? selectedRange?.label ?? selectedAddress;
  removeName.disabled = !entry;
}
$("sheet-named-ranges").addEventListener("click", () => {
  namedSheet.replaceChildren(...workbook.sheets.map((_, index) => new Option(sheetName(index))));
  namesStatus.textContent = "";
  renderNames();
  namesDialog.showModal();
});
namePicker.addEventListener("change", () => { namesStatus.textContent = ""; renderNames(namePicker.value); });
namesForm.querySelector("[data-close]").addEventListener("click", () => namesDialog.close());
namesForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const entry = normalizeNamedRange({ name: rangeName.value, sheet: namedSheet.value, range: namedCells.value });
  if (!entry) {
    namesStatus.textContent = "Enter a valid name and cell range. Names start with a letter or underscore and contain no spaces or cell references.";
    return;
  }
  const ranges = workbook.namedRanges ?? [];
  const existing = ranges.findIndex(({ name }) => name.toUpperCase() === entry.name.toUpperCase());
  if ((!namePicker.value && existing >= 0) || (existing < 0 && ranges.length >= 200)) {
    namesStatus.textContent = existing >= 0 ? "Select the existing name to change its range." : "This workbook already has 200 named ranges.";
    return;
  }
  recordEdit();
  if (existing < 0) ranges.push(entry);
  else ranges[existing] = entry;
  workbook.namedRanges = ranges;
  const expanded = expandNamedSheet(workbook.sheets, entry);
  save();
  if (expanded) render();
  else refreshValues();
  renderNames(entry.name);
  namesStatus.textContent = "Named range saved.";
});
removeName.addEventListener("click", () => {
  if (!namePicker.value) return;
  recordEdit();
  workbook.namedRanges = workbook.namedRanges.filter(({ name }) => name !== namePicker.value);
  save();
  refreshValues();
  renderNames();
  namesStatus.textContent = "Named range removed. Undo restores it.";
});
$("sheet-formula").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); event.currentTarget.blur(); }
});
for (const control of document.querySelectorAll("[data-sheet-format]")) {
  control.addEventListener("click", () => {
    recordEdit();
    const formats = currentSheet().formats ??= {};
    const format = control.dataset.sheetFormat;
    for (const address of selectionAddresses()) {
      if (format === "general") delete formats[address];
      else formats[address] = format;
    }
    refreshValues();
    save();
  });
}
$("sheet-autosum").addEventListener("click", () => {
  const row = Number(selectedAddress.slice(1));
  if (row === 1) { status("Select a cell below the values to sum."); return; }
  const column = selectedAddress[0];
  updateCell(selectedAddress, `=SUM(${column}1:${column}${row - 1})`);
});
$("sheet-recalculate").addEventListener("click", () => {
  const valueAt = workbookValues();
  const count = valueAt.recalculateAll();
  refreshValues(valueAt);
  status(`Recalculated ${count} ${count === 1 ? "formula" : "formulas"}.`);
});
const functionDialog = $("sheet-function-dialog");
const functionQuery = $("sheet-function-query");
const functionCopy = $("sheet-function-copy");
let matchingExample;
function filterFunctions() {
  const query = functionQuery.value.trim().toLowerCase();
  const terms = query.split(/\s+/).filter(Boolean);
  const examples = [...$("sheet-function-examples").children];
  const name = query.replace(/^=/, "").replace(/\($/, "");
  const exact = name && examples.find(example => example.querySelector("code").textContent.toLowerCase().startsWith(`=${name}(`));
  let count = 0;
  for (const example of examples) {
    const description = example.textContent.toLowerCase();
    example.hidden = exact ? example !== exact : !terms.every((term) => description.includes(term));
    if (!example.hidden) {
      matchingExample = example.querySelector("code");
      count++;
    }
  }
  functionCopy.disabled = count !== 1;
  $("sheet-function-count").textContent = !terms.length ? "" :
    count === 0 ? "No matching functions." : `${count} ${count === 1 ? "match" : "matches"}`;
}
$("sheet-function-help").addEventListener("click", () => {
  functionQuery.value = "";
  filterFunctions();
  functionDialog.showModal();
});
functionQuery.addEventListener("input", filterFunctions);
functionCopy.addEventListener("click", async () => {
  if (functionCopy.disabled || !matchingExample) return;
  const example = matchingExample;
  try {
    await navigator.clipboard.writeText(example.textContent);
    if (functionDialog.open && !functionCopy.disabled && example === matchingExample)
      $("sheet-function-count").textContent = "Example formula copied.";
  } catch {
    if (!functionDialog.open || functionCopy.disabled || example !== matchingExample) return;
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(example);
    selection.removeAllRanges();
    selection.addRange(range);
    $("sheet-function-count").textContent = "Example selected. Use your keyboard to copy it.";
  }
});
functionDialog.querySelector("form").addEventListener("submit", (event) => event.preventDefault());
$("sheet-function-close").addEventListener("click", () => functionDialog.close());
function applyGridVisibility(sheet) {
  grid.classList.toggle("sheets-no-gridlines", Boolean(sheet.hideGridlines));
  grid.classList.toggle("sheets-no-headings", Boolean(sheet.hideHeadings));
  $("sheet-gridlines").setAttribute("aria-pressed", String(!sheet.hideGridlines));
  $("sheet-headings").setAttribute("aria-pressed", String(!sheet.hideHeadings));
}
for (const [id, property] of [["sheet-gridlines", "hideGridlines"], ["sheet-headings", "hideHeadings"]]) {
  $(id).addEventListener("click", () => {
    const sheet = currentSheet();
    sheet[property] = !sheet[property];
    applyGridVisibility(sheet);
    refreshValues();
    save();
  });
}
for (const [id, property, imported] of [["sheet-freeze-row", "freezeFirstRow", "frozenRows"], ["sheet-freeze-column", "freezeFirstColumn", "frozenColumns"]]) {
  $(id).addEventListener("click", () => {
    recordEdit();
    const sheet = currentSheet();
    delete sheet[imported];
    sheet[property] = !sheet[property];
    save();
    render();
  });
}
function setFrozenPanes(rows, columns) {
  const sheet = currentSheet();
  if (rows === (sheet.frozenRows ?? Number(Boolean(sheet.freezeFirstRow))) && columns === frozenColumnCount(sheet)) return;
  recordEdit();
  sheet.freezeFirstRow = rows === 1;
  sheet.freezeFirstColumn = columns === 1;
  sheet.frozenRows = normalizeFreezeCount(rows, maxRows);
  sheet.frozenColumns = normalizeFreezeCount(columns, maxColumns);
  save();
  render();
  status(rows || columns ? `Freeze set at ${cellAddress(rows, columns)}. The rows above and columns to its left are frozen.` : "Panes unfrozen.");
}
$("sheet-freeze-active").addEventListener("click", () => setFrozenPanes(Number(selectedAddress.slice(1)) - 1, selectedAddress.charCodeAt(0) - 65));
$("sheet-unfreeze").addEventListener("click", () => setFrozenPanes(0, 0));
$("sheet-zoom").addEventListener("change", (event) => {
  const sheet = currentSheet();
  const next = Number(event.target.value);
  const ratio = next / (sheet.zoomPercent ?? 100);
  const { scrollTop, scrollLeft } = gridViewport;
  sheet.zoomPercent = next;
  save();
  refreshValues();
  gridViewport.scrollTo(scrollLeft * ratio, scrollTop * ratio);
  repaintWindow();
});
const findDialog = $("sheet-find-dialog");
$("sheet-find").addEventListener("click", () => {
  $("sheet-find-status").textContent = "";
  findDialog.showModal();
  $("sheet-find-query").focus();
});
$("sheet-find-close").addEventListener("click", () => findDialog.close());
$("sheet-find-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = $("sheet-find-query").value.trim().toLocaleLowerCase();
  if (!query) return;
  const sheet = currentSheet();
  const visible = new Set(visibleRows);
  const position = (address) => (Number(address.slice(1)) - 1) * maxColumns + address.charCodeAt(0) - 65;
  const addresses = Object.keys(sheet.cells).filter((address) => visible.has(Number(address.slice(1)) - 1))
    .sort((left, right) => position(left) - position(right));
  const next = addresses.findIndex((address) => position(address) > position(selectedAddress));
  const offset = next < 0 ? 0 : next;
  const valueAt = workbookValues();
  const match = [...addresses.slice(offset), ...addresses.slice(0, offset)].find((address) => {
    return [sheet.cells[address] ?? "", displayCell(valueAt(address), sheet.formats?.[address], undefined, workbook.date1904)]
      .some((value) => String(value).toLocaleLowerCase().includes(query));
  });
  if (!match) { $("sheet-find-status").textContent = "No matching cells."; return; }
  findDialog.close();
  revealField(match)?.focus();
  status(`Found in ${match}`);
});
grid.addEventListener("keydown", (event) => {
  const field = event.target;
  const address = field.dataset.cell;
  if (!address || event.isComposing || event.altKey) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && ["z", "y"].includes(key)) {
    event.preventDefault();
    $(key === "y" || event.shiftKey ? "sheet-redo" : "sheet-undo").click();
    revealField(selectedAddress)?.focus();
    return;
  }
  if (event.ctrlKey || event.metaKey) return;
  if (key === "f2" || key === "escape") {
    event.preventDefault();
    cellCaretMode = key === "f2";
    field.setSelectionRange(field.value.length, field.value.length);
    if (!cellCaretMode) selectRange(address, address);
    return;
  }
  const horizontal = key === "arrowleft" || key === "arrowright";
  if (horizontal && cellCaretMode) return;
  if (!horizontal && !["enter", "arrowup", "arrowdown"].includes(key)) return;
  event.preventDefault();
  const extend = event.shiftKey && key !== "enter";
  const edge = extend ? selectedRange?.label.split(":")[1] ?? address : address;
  const direction = key === "arrowup" || key === "arrowleft" || (key === "enter" && event.shiftKey) ? -1 : 1;
  const sheet = currentSheet();
  const row = Number(edge.slice(1)) - 1;
  const column = edge.charCodeAt(0) - 65;
  let destinationColumn = column + (horizontal ? direction : 0);
  if (horizontal) {
    while (sheet.hiddenColumns?.includes(destinationColumn + 1)) destinationColumn += direction;
  }
  if (destinationColumn < 0 || destinationColumn >= sheet.columns) return;
  const rowStep = horizontal ? 0 : direction;
  for (let destinationRow = row + rowStep; destinationRow >= 0 && destinationRow < sheet.rows; destinationRow += rowStep) {
    if (!visibleRows.includes(destinationRow)) {
      if (horizontal) break;
      continue;
    }
    const next = revealField(cellAddress(destinationRow, destinationColumn));
    if (extend) {
      selectRange(address, next.dataset.cell);
      next.scrollIntoView({ block: "nearest", inline: "nearest" });
    } else next.focus();
    break;
  }
});
$("sheet-add").addEventListener("click", () => {
  if (!canChangeStructure()) return;
  recordEdit();
  const name = uniqueName(`Sheet ${workbook.sheets.length + 1}`);
  workbook.active = workbook.sheets.push({ ...blankSheet(), name }) - 1;
  save();
  render();
  revealField("A1")?.focus();
});
$("sheet-add-row").addEventListener("click", () => {
  recordEdit();
  currentSheet().rows++;
  save();
  render();
});
$("sheet-add-column").addEventListener("click", () => {
  recordEdit();
  currentSheet().columns++;
  save();
  render();
});
$("sheet-hide-rows").addEventListener("click", () => {
  const sheet = currentSheet();
  if (sheet.protection) return;
  const row = Number(selectedAddress.slice(1)) - 1;
  const first = selectedRange?.firstRow ?? row;
  const last = selectedRange?.lastRow ?? row;
  const hidden = normalizeHiddenIndices([...(sheet.hiddenRows ?? []),
    ...Array.from({ length: last - first + 1 }, (_, index) => first + index + 1)], sheet.rows);
  if (hidden.length >= sheet.rows) { status("Keep at least one row visible."); return; }
  recordEdit();
  sheet.hiddenRows = hidden;
  const nearest = visibleRows.find((index) => index > last) ?? visibleRows.find((index) => index < first);
  selectedAddress = selectedAddress[0] + ((nearest ?? 0) + 1);
  selectedRange = null;
  save();
  render();
  status("Selected rows hidden.");
});
$("sheet-unhide-rows").addEventListener("click", () => {
  const sheet = currentSheet();
  if (sheet.protection || !sheet.hiddenRows?.length) return;
  recordEdit();
  sheet.hiddenRows = [];
  save();
  render();
  status("Manually hidden rows restored.");
});
$("sheet-hide-columns").addEventListener("click", () => {
  const sheet = currentSheet();
  if (sheet.protection) return;
  const column = selectedAddress.charCodeAt(0) - 64;
  const first = selectedRange ? selectedRange.firstColumn + 1 : column;
  const last = selectedRange ? selectedRange.lastColumn + 1 : column;
  const hidden = normalizeHiddenIndices([...(sheet.hiddenColumns ?? []),
    ...Array.from({ length: last - first + 1 }, (_, index) => first + index)], sheet.columns);
  if (hidden.length >= sheet.columns) { status("Keep at least one column visible."); return; }
  const visible = Array.from({ length: sheet.columns }, (_, index) => index + 1).filter((index) => !hidden.includes(index));
  const nearest = visible.find((index) => index > last) ?? visible.findLast((index) => index < first);
  recordEdit();
  sheet.hiddenColumns = hidden;
  selectedAddress = String.fromCharCode(64 + nearest) + selectedAddress.slice(1);
  selectedRange = null;
  save();
  render();
  status("Selected columns hidden.");
});
$("sheet-unhide-columns").addEventListener("click", () => {
  const sheet = currentSheet();
  if (sheet.protection || !sheet.hiddenColumns?.length) return;
  recordEdit();
  sheet.hiddenColumns = [];
  save();
  render();
  status("Hidden columns restored.");
});
const sizeDialog = $("sheet-size-dialog");
const sizeForm = sizeDialog.querySelector("form");
const sizeInput = sizeForm.elements.size;
let sizeSelection;
for (const [id, axis, property] of [["sheet-row-height", "row", "rowHeights"], ["sheet-column-width", "column", "columnWidths"]]) {
  $(id).addEventListener("click", () => {
    const sheet = currentSheet();
    const row = Number(selectedAddress.slice(1)) - 1;
    const column = selectedAddress.charCodeAt(0) - 65;
    const first = axis === "row" ? selectedRange?.firstRow ?? row : selectedRange?.firstColumn ?? column;
    const last = axis === "row" ? selectedRange?.lastRow ?? row : selectedRange?.lastColumn ?? column;
    sizeSelection = { sheet, property, first: first + 1, last: last + 1 };
    const { min, max } = sheetSizeLimits[axis];
    sizeInput.min = min;
    sizeInput.max = max;
    sizeInput.value = sheet[property]?.[first + 1] ?? (axis === "column" ? 104 : matchMedia("(max-width:700px)").matches ? 45 : 31);
    $("sheet-size-title").textContent = $(id).textContent;
    sizeDialog.showModal();
    sizeInput.select();
  });
}
function setSelectionSize(value) {
  const { sheet, property, first, last } = sizeSelection;
  if (sheet !== currentSheet() || sheet.protection) return;
  recordEdit();
  const sizes = sheet[property] ??= {};
  for (let index = first; index <= last; index++) {
    if (value === undefined) delete sizes[index];
    else sizes[index] = value;
  }
  sizeDialog.close();
  save();
  render();
}
sizeForm.addEventListener("submit", (event) => { event.preventDefault(); setSelectionSize(sizeInput.valueAsNumber); });
sizeForm.querySelector("[data-reset]").addEventListener("click", () => setSelectionSize());
sizeForm.querySelector("[data-close]").addEventListener("click", () => sizeDialog.close());
const csvDialog = $("sheet-csv-dialog");
const csvForm = csvDialog.querySelector("form");
let csvPreviewRequested = false;
let csvSource = "";
let csvRows;
function appendCsv(rows) {
  if (structureLocked()) throw new Error("Unprotect the workbook structure before importing a CSV.");
  if (workbook.sheets.length >= maxSheets) throw new Error("The workbook already contains 12 sheets.");
  const replaceBlank = isBlankWorkbook();
  const sheet = { ...blankSheet(), name: replaceBlank ? "Sheet 1" : uniqueName(`Sheet ${workbook.sheets.length + 1}`) };
  sheet.rows = Math.max(sheet.rows, rows.length);
  for (const [row, fields] of rows.entries()) {
    sheet.columns = Math.max(sheet.columns, fields.length);
    fields.forEach((value, column) => { if (value) sheet.cells[cellAddress(row, column)] = value; });
  }
  recordEdit();
  if (replaceBlank) workbook.sheets[0] = sheet;
  else workbook.active = workbook.sheets.push(sheet) - 1;
  save();
  render();
}
function renderCsvPreview() {
  const message = csvForm.querySelector("[role=status]");
  const table = csvForm.querySelector("table");
  const submit = csvForm.querySelector("[type=submit]");
  table.replaceChildren();
  csvRows = undefined;
  submit.disabled = true;
  try {
    const value = csvForm.elements.delimiter.value;
    csvRows = parseCsv(csvSource, value === "tab" ? "\t" : value);
    if (!csvRows.length) throw new Error("This file contains no records.");
    const columns = Math.max(...csvRows.map((row) => row.length));
    message.textContent = `${csvRows.length} rows · ${columns} columns${csvRows.length > 8 ? " · First 8 shown" : ""}`;
    const body = table.createTBody();
    for (const row of csvRows.slice(0, 8)) {
      const line = body.insertRow();
      for (const value of row) line.insertCell().textContent = value;
    }
    submit.disabled = false;
  } catch (error) { message.textContent = error.message; }
}
csvForm.elements.delimiter.addEventListener("change", renderCsvPreview);
csvForm.querySelector("[data-close]").addEventListener("click", () => csvDialog.close());
csvDialog.addEventListener("close", () => { csvSource = ""; csvRows = undefined; });
csvForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!csvRows?.length) return;
  try {
    appendCsv(csvRows);
    csvDialog.close();
  } catch (error) { csvForm.querySelector("[role=status]").textContent = error.message; }
});
$("sheet-open").addEventListener("click", () => { csvPreviewRequested = false; $("sheet-file").click(); });
$("sheet-open-preview").addEventListener("click", () => { csvPreviewRequested = true; $("sheet-file").click(); });
$("sheet-file").addEventListener("cancel", () => { csvPreviewRequested = false; });
$("sheet-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  const preview = csvPreviewRequested;
  csvPreviewRequested = false;
  event.target.value = "";
  if (!file) return;
  if (!canChangeStructure()) return;
  if (workbook.sheets.length >= maxSheets) { status("The workbook already contains 12 sheets."); return; }
  if (file.size > 1024 * 1024) { status("Choose a CSV file under 1 MB."); return; }
  try {
    const text = (await file.text()).replace(/^\uFEFF/, "");
    if (preview) {
      csvSource = text;
      renderCsvPreview();
      csvDialog.showModal();
    } else {
      appendCsv(parseCsv(text));
    }
  } catch (error) {
    status(error.message || "This CSV could not be opened.");
  }
});
$("workbook-open").addEventListener("click", () => $("workbook-file").click());
$("workbook-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (/\.xls$/i.test(file.name)) { status("Save this legacy Excel workbook as XLSX, then open it in Sheets."); return; }
  if (file.size > 4 * 1024 * 1024) { status("Choose an XLSX file under 4 MB."); return; }
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!canChangeStructure()) return;
    const { sheets, date1904, namedRanges, protection } = importWorkbook(bytes, window.fflate);
    const emptyWorkbook = isBlankWorkbook();
    const existing = emptyWorkbook ? [] : workbook.sheets;
    if (existing.length && (protection || workbook.protection)) {
      status("Open the protected XLSX in a new workbook to retain its protection settings.");
      return;
    }
    if (existing.length && date1904 !== Boolean(workbook.date1904)) {
      status("This file uses a different date system. Open it in a new workbook.");
      return;
    }
    if (existing.length + sheets.length > maxSheets) { status("The import would exceed the workbook’s 12-sheet limit."); return; }
    const existingNames = existing.length ? workbook.namedRanges ?? [] : [];
    const defined = new Set(existingNames.map(({ name }) => name.toUpperCase()));
    if (namedRanges.some(({ name }) => defined.has(name.toUpperCase())) || existingNames.length + namedRanges.length > 200) {
      status("The incoming workbook has conflicting or too many named ranges. Open it in a new workbook.");
      return;
    }
    const tables = tableNamesOn([...existing, ...sheets]);
    const names = new Set([...defined, ...namedRanges.map(({ name }) => name.toUpperCase())]);
    if (new Set(tables).size !== tables.length || tables.some((name) => names.has(name))) {
      status("A table name conflicts with another table or named range. Open the file in a new workbook.");
      return;
    }
    const used = new Set(existing.map((_, index) => sheetName(index).toUpperCase()));
    const renamed = new Map();
    for (const [index, sheet] of sheets.entries()) {
      const original = sheet.name || `Sheet ${index + 1}`;
      sheet.name = uniqueName(original, used);
      used.add(sheet.name.toUpperCase());
      if (sheet.name !== original) renamed.set(original.toUpperCase(), sheet.name);
    }
    if (renamed.size) for (const sheet of sheets) {
      for (const address of Object.keys(sheet.cells)) sheet.cells[address] = renameSheetReferences(sheet.cells[address], renamed);
      retargetSheetLinks(sheet, renamed);
    }
    const importedNames = namedRanges.map((entry) => ({ ...entry, sheet: renamed.get(entry.sheet.toUpperCase()) ?? entry.sheet }));
    for (const entry of importedNames) expandNamedSheet(sheets, entry);
    recordEdit();
    const firstVisible = sheets.findIndex((sheet) => !sheet.hidden);
    if (firstVisible < 0) sheets[0].hidden = false;
    for (const sheet of sheets) if (sheet.pivot) sheet.pivot.source += existing.length;
    workbook = {
      name: existing.length ? workbook.name : file.name.replace(/\.xlsx$/i, "").slice(0, 100),
      active: existing.length + Math.max(0, firstVisible), sheets: [...existing, ...sheets], date1904,
      namedRanges: [...existingNames, ...importedNames], protection,
    };
    save();
    render();
    status(sheets.some(({ frozenRows, frozenColumns }) => frozenRows || frozenColumns)
      ? "Imported. Frozen panes are pinned where they fit. The full freeze is kept in Excel downloads."
      : "Excel data and supported workbook settings imported.");
  } catch (error) {
    status(error.message || "This Excel file could not be opened.");
  }
});

function download(content, type, filename) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$("sheet-export").addEventListener("click", () => {
  download(toCsv(currentSheet().cells, workbookValues()), "text/csv;charset=utf-8", "adigun-sheet-" + (workbook.active + 1) + ".csv");
  status("CSV contains values from the current sheet. Download Excel to keep formulas, formatting, and other sheets.");
});
$("workbook-export").addEventListener("click", () => {
  try {
    const name = workbook.name.trim().replace(/[\\/:*?"<>|]/g, "-") || defaultWorkbookName;
    const staticPivots = [];
    const bytes = exportWorkbook(workbook.sheets, window.fflate, workbook.date1904, workbook.namedRanges,
      (name) => staticPivots.push(name), workbook.protection);
    download(bytes, xlsxMime, name + ".xlsx");
    if (staticPivots.length) status(`Exported. Static pivot summaries: ${staticPivots.join(", ")}. Refresh the summaries and check the source headers before exporting again.`);
  } catch (error) {
    status(error.message || "The Excel workbook could not be exported.");
  }
});

$("workbook-title").addEventListener("change", (event) => {
  const name = event.target.value.trim() || defaultWorkbookName;
  event.target.value = name;
  if (name === workbook.name) return;
  recordEdit();
  workbook.name = name;
  save();
});
$("workbook-save").addEventListener("click", save);
$("workbook-new").addEventListener("click", () => {
  if (!isBlankWorkbook() &&
    !window.confirm("Start a new workbook? Download a copy first if you want to keep this one.")) return;
  recordEdit();
  workbook = { name: defaultWorkbookName, active: 0, sheets: [blankSheet()] };
  selectedAddress = "A1";
  save();
  render();
  $("workbook-title").focus();
});

const manageDialog = $("sheet-manage-dialog");
const manageForm = manageDialog.querySelector("form");
const managedSheet = manageForm.elements.sheet;
const manageStatus = manageForm.querySelector("[role=status]");

function manageButton(action) { return manageForm.querySelector(`[data-manage="${action}"]`); }

function renderManagement(index = Number(managedSheet.value)) {
  managedSheet.replaceChildren(...workbook.sheets.map((sheet, position) => new Option(
    sheetName(position) + (sheet.hidden ? " (hidden)" : ""), position,
  )));
  managedSheet.value = index;
  const sheet = workbook.sheets[index];
  const visible = workbook.sheets.filter((item) => !item.hidden).length;
  manageForm.elements.label.value = sheetName(index);
  manageButton("duplicate").disabled = workbook.sheets.length >= maxSheets;
  manageButton("earlier").disabled = index === 0;
  manageButton("later").disabled = index === workbook.sheets.length - 1;
  manageButton("visibility").textContent = sheet.hidden ? "Unhide" : "Hide";
  manageButton("visibility").disabled = !sheet.hidden && visible < 2;
  manageButton("delete").disabled = !sheet.hidden && visible < 2;
}

function finishManagement(index) {
  save();
  render();
  renderManagement(index);
}

$("sheet-manage").addEventListener("click", () => {
  if (!canChangeStructure()) return;
  manageStatus.textContent = "";
  renderManagement(workbook.active);
  manageDialog.showModal();
});
managedSheet.addEventListener("change", () => renderManagement());
manageForm.querySelector("[data-close]").addEventListener("click", () => manageDialog.close());
manageForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!canChangeStructure()) return;
  const index = Number(managedSheet.value);
  const previous = sheetName(index);
  const name = manageForm.elements.label.value.trim();
  if (!name || name.length > 31 || /[\\/:?*\[\]]/.test(name) || /^'|'$/.test(name) ||
    workbook.sheets.some((_, position) => position !== index && sheetName(position).toUpperCase() === name.toUpperCase())) {
    manageStatus.textContent = "Enter a unique Excel sheet name without brackets, slashes, colons, question marks or asterisks.";
    return;
  }
  if (name === previous) return;
  recordEdit();
  workbook.sheets[index].name = name;
  const names = new Map([[previous.toUpperCase(), name]]);
  for (const entry of workbook.namedRanges ?? []) {
    if (entry.sheet.toUpperCase() === previous.toUpperCase()) entry.sheet = name;
  }
  for (const sheet of workbook.sheets) {
    for (const address of Object.keys(sheet.cells)) sheet.cells[address] = renameSheetReferences(sheet.cells[address], names);
    retargetSheetLinks(sheet, names);
  }
  manageStatus.textContent = "Sheet renamed.";
  finishManagement(index);
});

function sheetMutation(action) {
  if (!canChangeStructure()) return;
  const index = Number(managedSheet.value);
  const sheet = workbook.sheets[index];
  const current = currentSheet();
  if (action === "delete") {
    const hasDependentPivots = workbook.sheets.some(item => item !== sheet && item.pivot?.source === index);
    const impact = hasDependentPivots ? " PivotTables that use this source will become static cells." : "";
    if (!window.confirm(`Delete ${sheetName(index)}?${impact} Use Undo to restore it before closing the workbook.`)) return;
  }
  recordEdit();
  const before = [...workbook.sheets];
  for (const [position, item] of before.entries()) item.name ||= `Sheet ${position + 1}`;
  if (action === "duplicate") {
    const copy = { ...structuredClone(sheet), name: uniqueName(sheet.name + " copy"), hidden: false };
    workbook.sheets.push(copy);
    for (const table of copy.tables ?? []) table.name = availableTableName();
    workbook.active = workbook.sheets.length - 1;
    finishManagement(workbook.active);
    return;
  }
  if (action === "visibility") sheet.hidden = !sheet.hidden;
  if (action === "delete") {
    workbook.namedRanges = (workbook.namedRanges ?? []).filter((entry) => entry.sheet.toUpperCase() !== sheet.name.toUpperCase());
    workbook.sheets.splice(index, 1);
  }
  if (action === "earlier" || action === "later") {
    const target = index + (action === "earlier" ? -1 : 1);
    [workbook.sheets[index], workbook.sheets[target]] = [workbook.sheets[target], workbook.sheets[index]];
  }
  workbook.active = workbook.sheets.indexOf(current);
  if (workbook.active < 0 || current.hidden) workbook.active = workbook.sheets.findIndex((item) => !item.hidden);
  for (const item of workbook.sheets) {
    if (!item.pivot) continue;
    const source = workbook.sheets.indexOf(before[item.pivot.source]);
    if (source < 0) delete item.pivot;
    else item.pivot.source = source;
  }
  const destination = workbook.sheets.indexOf(sheet);
  finishManagement(destination < 0 ? workbook.active : destination);
}
for (const button of manageForm.querySelectorAll("[data-manage]")) {
  button.addEventListener("click", () => sheetMutation(button.dataset.manage));
}

bindSheetPrinting({
  activeSheet: currentSheet,
  activeWorkbook: () => workbook,
  selection: () => selectedRange?.label || "",
  change: (settings) => {
    recordEdit();
    currentSheet().print = settings;
    save();
  },
});

render();
