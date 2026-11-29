export const maxRows = 9999;
export const maxColumns = 26;
export function normalizeFreezeCount(count, axisLimit) {
  return Number.isInteger(count) && count > 1 && count < axisLimit ? count : undefined;
}
export const maxCellLength = 4000;
export const numberFormats = { general: 0, number: 4, percent: 10, decimal: 2, date: 14, integer: 3, scientific: 11 };
export const conditionalColors = { yellow: "FFF3B8", green: "D6F3DE", red: "FFDDE3" };
export const spreadsheetFonts = ["Arial", "Calibri", "Georgia", "Times New Roman", "Courier New"];
export const protectionCredentials = ["password", "algorithmName", "hashValue", "saltValue", "spinCount"];
export const workbookProtectionCredentials = ["workbook", "revisions"].flatMap((prefix) =>
  ["Password", "AlgorithmName", "HashValue", "SaltValue", "SpinCount"].map((suffix) => prefix + suffix));
const workbookProtectionOptions = ["lockStructure", "lockWindows", "lockRevision"];
const protectionOptions = ["objects", "scenarios", "formatCells", "formatColumns", "formatRows",
  "insertColumns", "insertRows", "insertHyperlinks", "deleteColumns", "deleteRows",
  "selectLockedCells", "sort", "autoFilter", "pivotTables", "selectUnlockedCells"];

function normalizeProtection(input, credentials, options) {
  if (!input || typeof input !== "object") return null;
  const protection = {};
  for (const name of credentials) {
    if (typeof input[name] === "string" && input[name].length > 0 && input[name].length <= 2048) {
      protection[name] = input[name];
    }
  }
  for (const name of options) {
    if (typeof input[name] === "boolean") protection[name] = input[name];
  }
  return protection;
}

export function normalizeSheetProtection(input) {
  return normalizeProtection(input, protectionCredentials, protectionOptions);
}

export function normalizeWorkbookProtection(input) {
  const protection = normalizeProtection(input, workbookProtectionCredentials, workbookProtectionOptions);
  return protection && Object.keys(protection).length ? protection : null;
}

export function normalizePrintSettings(input) {
  const settings = input ?? {};
  const validRange = normalizeConditionalRule({ range: settings.range, operator: "equal", threshold: 0, color: "yellow" });
  return {
    range: validRange?.range || "",
    paper: settings.paper === "letter" ? "letter" : "a4",
    orientation: settings.orientation === "landscape" ? "landscape" : "portrait",
    grid: settings.grid !== false,
    repeat: settings.repeat === true,
    scale: Number.isInteger(settings.scale) && settings.scale >= 25 && settings.scale <= 100 ? settings.scale : "fit",
    margins: Object.fromEntries(["top", "right", "bottom", "left"].map((side) => {
      const value = settings.margins?.[side];
      return [side, Number.isFinite(value) && value >= 5 && value <= 40 ? Math.round(value) : 12];
    })),
  };
}

export function normalizeCellStyle(input) {
  const value = input ?? {};
  const style = {};
  for (const key of ["bold", "italic", "underline", "border"]) if (value[key] === true) style[key] = true;
  if (spreadsheetFonts.includes(value.font)) style.font = value.font;
  if (Number.isInteger(value.size) && value.size >= 8 && value.size <= 36) style.size = value.size;
  if (["left", "center", "right"].includes(value.align)) style.align = value.align;
  for (const key of ["color", "fill"]) if (/^[a-f0-9]{6}$/i.test(value[key] ?? "")) style[key] = value[key].toUpperCase();
  return style;
}

export function normalizeConditionalRule(input) {
  const { range, operator, threshold, color } = input ?? {};
  if (typeof range !== "string" || !["greaterThan", "lessThan", "equal"].includes(operator) ||
    !Number.isFinite(threshold) || !Object.hasOwn(conditionalColors, color)) return null;
  const match = /^([A-Z])([1-9]\d{0,3})(?::([A-Z])([1-9]\d{0,3}))?$/.exec(range.toUpperCase().trim());
  if (!match) return null;
  const [, left, top, right = left, bottom = top] = match;
  if (right < left || Number(bottom) < Number(top)) return null;
  return { range: match[0], operator, threshold, color };
}

export function conditionalFill(rule) {
  if (!rule) return () => "";
  const [first, last = first] = rule.range.split(":");
  return (address, value) => {
    if (address[0] < first[0] || address[0] > last[0] || Number(address.slice(1)) < Number(first.slice(1)) ||
      Number(address.slice(1)) > Number(last.slice(1)) || !String(value).trim() || !Number.isFinite(Number(value))) return "";
    const number = Number(value);
    const match = rule.operator === "greaterThan" ? number > rule.threshold :
      rule.operator === "lessThan" ? number < rule.threshold : number === rule.threshold;
    return match ? conditionalColors[rule.color] : "";
  };
}

export function validationOptions(value) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" ||
    !item || /[",\r\n]/.test(item) || /^[=']/.test(item))) return [];
  const options = [...new Set(value)];
  return options.join(",").length <= 253 ? options : [];
}

export function parseSheetFilter(input) {
  const { range, column, value } = input ?? {};
  if (typeof range !== "string" || typeof column !== "string" || typeof value !== "string" ||
    !value || value.length > 255) return null;
  const match = /^([A-Z])([1-9]\d{0,3}):([A-Z])([1-9]\d{0,3})$/.exec(range.toUpperCase().trim());
  if (!match) return null;
  const [, left, first, right, last] = match;
  const key = column.toUpperCase().trim();
  if (!/^[A-Z]$/.test(key) || key < left || key > right || Number(last) <= Number(first)) return null;
  return { range: match[0], column: key, value };
}

export function normalizeHiddenIndices(value, limit = maxRows) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((row) => Number.isInteger(row) && row >= 1 && row <= limit))].sort((a, b) => a - b);
}

export const sheetSizeLimits = { row: { min: 24, max: 240 }, column: { min: 64, max: 500 } };

export function normalizeSheetSizes(input, limit, { min, max }) {
  return Object.fromEntries(Object.entries(input ?? {}).flatMap(([key, size]) => {
    const index = Number(key);
    return Number.isInteger(index) && index >= 1 && index <= limit &&
      Number.isFinite(size) && size >= min && size <= max ? [[index, Math.round(size)]] : [];
  }));
}

export function hiddenFilterRows(filter, valueAt) {
  if (!filter) return new Set();
  const [, first, last] = /^[A-Z](\d+):[A-Z](\d+)$/.exec(filter.range);
  const hidden = new Set();
  for (let row = Number(first) + 1; row <= Number(last); row++) {
    if (String(valueAt(filter.column + row)).toUpperCase() !== filter.value.toUpperCase()) hidden.add(row);
  }
  return hidden;
}

function recordBounds(sheet, range, column) {
  const target = parseSheetFilter({ range, column, value: "sort" });
  if (!target) throw new Error("Choose a header row, data rows and a column within the range.");
  const [start, end] = target.range.split(":");
  const first = Number(start.slice(1));
  const last = Number(end.slice(1));
  if (last > sheet.rows || end.charCodeAt(0) - 64 > sheet.columns) throw new Error("Choose a range within this sheet.");
  const left = start.charCodeAt(0) - 65;
  const right = end.charCodeAt(0) - 65;
  return { left, right, rows: Array.from({ length: last - first }, (_, index) => first + index + 1), column: target.column };
}

export function workbookLinkTarget(value) {
  const match = /^#(?:'((?:[^']|'')+)'|([^'!]+))!\$?([A-Z])\$?([1-9]\d{0,3})$/i.exec(value);
  if (!match || Number(match[4]) > maxRows) return null;
  const sheet = match[1]?.replaceAll("''", "'") ?? match[2];
  if (sheet.length > 31 || /[\\/:?*\[\]\u0000-\u001f]/.test(sheet)) return null;
  return { sheet, address: match[3].toUpperCase() + match[4] };
}

export function normalizeCellLink(value) {
  if (typeof value !== "string" || value.length > 4000) return "";
  if (value.trim().startsWith("#")) {
    const target = workbookLinkTarget(value.trim());
    if (target) return "#'" + target.sheet.replaceAll("'", "''") + "'!" + target.address;
    const name = value.trim().slice(1);
    return validDefinedName(name) ? "#" + name : "";
  }
  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

function rewriteRecordRows(sheet, { left, right, rows }, order) {
  const keys = ["cells", "formats", "validation", "styles", "unlockedCells", "links", "notes"];
  const result = Object.fromEntries(keys.map((key) => [key, { ...sheet[key] }]));
  for (const [offset, targetRow] of rows.entries()) {
    const sourceRow = order[offset];
    for (let index = left; index <= right; index++) {
      const destination = cellAddress(targetRow - 1, index);
      const source = sourceRow ? cellAddress(sourceRow - 1, index) : "";
      for (const key of keys) {
        const value = sourceRow ? sheet[key]?.[source] : undefined;
        if (value === undefined) delete result[key][destination];
        else result[key][destination] = key === "cells" ? shiftCellFormula(value, targetRow - sourceRow, 0) : value;
      }
    }
  }
  return result;
}

export function sortSheetRange(sheet, { range, column, direction }, valueAt) {
  if (!["asc", "desc"].includes(direction)) throw new Error("Choose ascending or descending order.");
  const record = recordBounds(sheet, range, column);
  const { rows } = record;
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  const numeric = (value) => typeof value === "number" || typeof value === "string" &&
    /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()) && Number.isFinite(Number(value));
  const values = new Map(rows.map((row) => [row, valueAt(record.column + row)]));
  const compare = (a, b) => {
    if (a === "" || b === "") return Number(a === "") - Number(b === "");
    let difference;
    if (numeric(a) && numeric(b)) difference = Number(a) - Number(b);
    else if (numeric(a) !== numeric(b)) difference = numeric(a) ? -1 : 1;
    else difference = collator.compare(String(a), String(b));
    return direction === "asc" ? difference : -difference;
  };
  const order = rows.slice().sort((a, b) => compare(values.get(a), values.get(b)));
  return rewriteRecordRows(sheet, record, order);
}

export function removeDuplicateRecords(sheet, range, valueAt, keyColumns = "", { keepBlankKeys = false } = {}) {
  const record = recordBounds(sheet, range, String(range).trim()[0]);
  const columns = keyColumns.trim() ? [...new Set(keyColumns.toUpperCase().split(",").map(column => column.trim()))] : [];
  if (columns.some(column => !/^[A-Z]$/.test(column) ||
      column.charCodeAt(0) - 65 < record.left || column.charCodeAt(0) - 65 > record.right)) {
    throw new Error("Enter comma-separated column letters within the record range.");
  }
  const seen = new Set();
  let duplicates = 0;
  const order = record.rows.filter((row) => {
    const values = Array.from({ length: record.right - record.left + 1 }, (_, offset) =>
      String(valueAt(cellAddress(row - 1, record.left + offset))).toUpperCase());
    if (values.every((value) => value === "")) return false;
    const keyValues = columns.length ? columns.map(column => values[column.charCodeAt(0) - 65 - record.left]) : values;
    if (keepBlankKeys && keyValues.every(value => value === "")) return true;
    const key = JSON.stringify(keyValues);
    if (seen.has(key)) { duplicates++; return false; }
    seen.add(key);
    return true;
  });
  return { duplicates, ...(duplicates ? { records: rewriteRecordRows(sheet, record, order) } : {}) };
}

export function splitColumnText(sheet, range, delimiter) {
  const match = /^([A-Z])([1-9]\d{0,3})(?::\1([1-9]\d{0,3}))?$/.exec(String(range).trim().toUpperCase());
  if (!match || ![",", ";", "\t", "|"].includes(delimiter)) throw new Error("Select cells in one column and choose a separator.");
  const [, letter, start, end = start] = match;
  const column = letter.charCodeAt(0) - 65;
  if (Number(start) > Number(end) || Number(end) > sheet.rows || column >= sheet.columns) throw new Error("Select a range within this sheet.");
  const changes = [];
  for (let row = Number(start); row <= Number(end); row++) {
    const source = sheet.cells[letter + row] ?? "";
    if (!source || !source.includes(delimiter)) continue;
    if (source.startsWith("=")) throw new Error("Select text cells without formulas.");
    const parsed = parseCsv(source, delimiter);
    if (parsed.length !== 1 || parsed[0].length + column > maxColumns) throw new Error("Split text exceeds the available columns.");
    for (const [index, value] of parsed[0].entries()) {
      const address = cellAddress(row - 1, column + index);
      if (index && sheet.cells[address]) throw new Error(`The split would overwrite ${address}. Clear that cell first.`);
      changes.push([address, /^[=']/.test(value) ? "'" + value : value]);
    }
  }
  return changes;
}

export function normalizeSheetTable(input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const range = typeof input?.range === "string" ? input.range.trim().toUpperCase() : "";
  const match = /^([A-Z])([1-9]\d{0,3}):([A-Z])([1-9]\d{0,3})$/.exec(range);
  if (!/^[A-Za-z_][\w]{0,30}$/.test(name) || /^(?:[A-Z]{1,3}[1-9]\d*|R\d+C\d+|R|C)$/i.test(name) || !match) return null;
  const [, left, top, right, bottom] = match;
  if (left > right || Number(top) >= Number(bottom)) return null;
  return { name, range, firstRow: Number(top), lastRow: Number(bottom), firstColumn: left.charCodeAt(0) - 65, lastColumn: right.charCodeAt(0) - 65 };
}

export function sheetTableHeaders(table, cells) {
  const headers = Array.from({ length: table.lastColumn - table.firstColumn + 1 }, (_, index) =>
    cells[cellAddress(table.firstRow - 1, table.firstColumn + index)]?.trim() ?? "");
  if (headers.some((name) => !name || name.length > 255 || name.startsWith("=") || /^[+-]?\d+(?:\.\d+)?$/.test(name)) ||
      new Set(headers.map((name) => name.toUpperCase())).size !== headers.length) return null;
  return headers;
}

export function sheetTablesOverlap(left, right) {
  return left.firstRow <= right.lastRow && right.firstRow <= left.lastRow &&
    left.firstColumn <= right.lastColumn && right.firstColumn <= left.lastColumn;
}

export function normalizeSheetTables(source) {
  const tables = [];
  for (const entry of (Array.isArray(source) ? source : [source]).slice(0, 32)) {
    const table = normalizeSheetTable(entry);
    if (table && !tables.some((other) => sheetTablesOverlap(other, table) || other.name.toUpperCase() === table.name.toUpperCase())) {
      tables.push(table);
    }
  }
  return tables;
}

export function parseChartRange(range = "") {
  if (typeof range !== "string") return null;
  const match = /^([A-Z])([1-9]\d{0,3}):([A-Z])([1-9]\d{0,3})$/.exec(range.toUpperCase().trim());
  if (!match) return null;
  const [, labels, first, values, last] = match;
  if (values.charCodeAt(0) - labels.charCodeAt(0) !== 1 || Number(last) <= Number(first)) return null;
  return { range: match[0], labels, values, first: Number(first), last: Number(last) };
}

export function chartValues(chart, valueAt) {
  const values = [];
  for (let row = chart.first + 1; row <= chart.last; row++) {
    const raw = String(valueAt(chart.values + row)).trim();
    if (!raw || !Number.isFinite(Number(raw))) continue;
    const label = String(valueAt(chart.labels + row)).trim();
    values.push({ label: label || `Row ${row}`, value: Number(raw) });
  }
  return values;
}

export function displayCell(value, format, locale, date1904 = false) {
  if (typeof value === "boolean") return formulaText(value);
  if (!Object.hasOwn(numberFormats, format) || format === "general") return value;
  const numeric = typeof value === "number" || (typeof value === "string" && numericLiteral.test(value.trim()));
  if (!numeric || !Number.isFinite(Number(value))) return value;
  if (format === "date") {
    const parts = serialDateParts(Number(value), date1904);
    return parts ? parts.map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0")).join("-") : value;
  }
  const digits = format === "integer" ? 0 : 2;
  return new Intl.NumberFormat(locale, {
    style: format === "percent" ? "percent" : "decimal",
    notation: format === "scientific" ? "scientific" : "standard",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: format !== "decimal" && format !== "scientific",
  }).format(Number(value));
}

export function parseCsv(source, delimiter = ",") {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let quoteClosed = false;
  const finishField = () => {
    if (row.length >= maxColumns || field.length > maxCellLength) throw new Error("CSV exceeds the sheet’s column or cell limit.");
    row.push(field);
    field = "";
    quoteClosed = false;
  };
  const finishRow = () => {
    if (rows.length >= maxRows) throw new Error("CSV exceeds the 9,999-row limit.");
    finishField();
    rows.push(row);
    row = [];
  };
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') { field += '"'; index++; }
      else if (character === '"') { quoted = false; quoteClosed = true; }
      else field += character;
    } else if (character === delimiter) finishField();
    else if (character === "\r" || character === "\n") {
      if (character === "\r" && source[index + 1] === "\n") index++;
      finishRow();
    } else if (character === '"' && !field && !quoteClosed) quoted = true;
    else if (quoteClosed || character === '"') throw new Error("CSV contains an invalid quoted field.");
    else field += character;
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted field.");
  if (field || row.length || quoteClosed) finishRow();
  return rows;
}

export function cellAddress(row, column) {
  return String.fromCharCode(65 + column) + (row + 1);
}

export function shiftCellFormula(value, rowDelta, columnDelta) {
  if (!value.startsWith("=")) return value;
  return value.replace(/(?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!\$?[A-Za-z]\$?\d+|\$?[A-Za-z]\$?\d+(?![\w.])|[A-Za-z_][\w.]*|"(?:[^"]|"")*"|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/gi, (token) => {
    const separator = token.lastIndexOf("!") + 1;
    const match = /^(\$?)([A-Za-z])(\$?)([1-9]\d{0,3})$/.exec(token.slice(separator));
    if (!match) return token;
    const [, absoluteColumn, letter, absoluteRow, digits] = match;
    const column = letter.toUpperCase().charCodeAt(0) - 65 + (absoluteColumn ? 0 : columnDelta);
    const row = Number(digits) - 1 + (absoluteRow ? 0 : rowDelta);
    if (column < 0 || column >= maxColumns || row < 0 || row >= maxRows) return "#REF!";
    const address = cellAddress(row, column);
    return token.slice(0, separator) + absoluteColumn + address[0] + absoluteRow + address.slice(1);
  });
}

export function renameSheetReferences(value, names) {
  if (!value.startsWith("=")) return value;
  return value.replace(/"(?:[^"]|"")*"|('(?:[^']|'')+'|[A-Za-z_][\w.]*)!(?=\$?[A-Za-z]\$?\d+)/g, (part, name) => {
    const key = name?.replace(/^'|'$/g, "").replaceAll("''", "'").toUpperCase();
    const replacement = names.get(key);
    return replacement ? "'" + replacement.replaceAll("'", "''") + "'!" : part;
  });
}

export const pivotAggregates = ["sum", "count", "countNums", "average", "min", "max"];

export function buildPivot(cells, { range, group, measure, aggregate }, valueAt = calculateSheet(cells)) {
  const match = /^([A-Z])([1-9]\d{0,3}):([A-Z])([1-9]\d{0,3})$/.exec(range.toUpperCase().trim());
  if (!match) throw new Error("Enter a source range such as A1:D20, including the header row.");
  const [, left, first, right, last] = match;
  const groupColumn = group.toUpperCase().trim();
  const valueColumn = measure.toUpperCase().trim();
  const inRange = (column) => /^[A-Z]$/.test(column) && column >= left && column <= right;
  if (+first >= +last || !inRange(groupColumn) || !inRange(valueColumn) || !pivotAggregates.includes(aggregate)) {
    throw new Error("Choose a header row, data rows, and columns within the source range.");
  }
  const groups = new Map();
  for (let row = +first + 1; row <= +last; row++) {
    const label = valueAt(groupColumn + row);
    const value = valueAt(valueColumn + row);
    if (label === "") continue;
    if (!groups.has(label)) groups.set(label, { sum: 0, count: 0, min: Infinity, max: -Infinity });
    const bucket = groups.get(label);
    if (aggregate === "count") { if (value !== "") bucket.count++; continue; }
    if (value === "" || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(value).trim())) continue;
    const number = Number(value);
    if (!Number.isFinite(number)) continue;
    bucket.sum += number;
    bucket.count++;
    bucket.min = Math.min(bucket.min, number);
    bucket.max = Math.max(bucket.max, number);
  }
  const literal = (value) => /^[=']/.test(String(value)) ? "'" + value : String(value);
  const result = {
    A1: literal(valueAt(groupColumn + first) || groupColumn),
    B1: literal((aggregate === "countNums" ? "COUNT NUMBERS" : aggregate.toUpperCase()) + " of " + (valueAt(valueColumn + first) || valueColumn)),
  };
  let row = 2;
  for (const [label, { sum, count, min, max }] of groups) {
    result["A" + row] = literal(label);
    const values = { sum, count, countNums: count, average: count ? sum / count : 0, min: count ? min : 0, max: count ? max : 0 };
    const value = values[aggregate];
    result["B" + row++] = Number.isFinite(value) ? String(value) : "#VALUE!";
  }
  return { cells: result, rows: Math.max(20, row - 1), columns: 8 };
}

export function calculateSheet(cells) {
  return calculateWorkbook([{ cells }], 0);
}

const numericLiteral = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const formulaError = /^#(?:(?:CYCLE|ERROR|VALUE|REF|DIV\/0|NUM|NULL)!|N\/A|NAME\?)$/;
const emptyReference = Symbol("empty reference");
function formulaText(value) {
  if (value === emptyReference) return "";
  return typeof value === "boolean" ? String(value).toUpperCase() : String(value);
}

function logicalValue(value) {
  if (value === emptyReference) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value !== 0;
  throw new Error("#VALUE!");
}

function compareFormulaValues(left, right) {
  const defaultValue = { number: 0, boolean: false, string: "" };
  if (left === emptyReference) left = defaultValue[typeof right] ?? 0;
  if (right === emptyReference) right = defaultValue[typeof left] ?? 0;
  const types = ["number", "string", "boolean"];
  if (typeof left !== typeof right) return types.indexOf(typeof left) - types.indexOf(typeof right);
  if (typeof left === "string") {
    left = left.toUpperCase();
    right = right.toUpperCase();
  }
  return left === right ? 0 : left < right ? -1 : 1;
}

function lookupPattern(text) {
  const tokens = Array.from(text.toUpperCase().matchAll(/~[~?*]|[?*]|[\s\S]/gu), ([token]) => token);
  return (value) => {
    if (typeof value !== "string") return false;
    const letters = Array.from(value.toUpperCase());
    let letter = 0;
    let token = 0;
    let star = -1;
    let retry = 0;
    while (letter < letters.length) {
      const next = tokens[token];
      if (next === "*") {
        star = token++;
        retry = letter;
      } else if (next === "?" || next === letters[letter] || next === "~" + letters[letter]) {
        token++;
        letter++;
      } else if (star >= 0) {
        token = star + 1;
        letter = ++retry;
      } else return false;
    }
    return tokens.slice(token).every((remaining) => remaining === "*");
  };
}
const textFunctions = new Map([
  ["LEN", (text) => text.length],
  ["LOWER", (text) => text.toLowerCase()],
  ["UPPER", (text) => text.toUpperCase()],
  ["TRIM", (text) => text.replace(/^ +| +$/g, "").replace(/ +/g, " ")],
]);
const millisecondsPerDay = 86400000;
const excel1900 = Date.UTC(1899, 11, 31);
const excel1904 = Date.UTC(1904, 0, 1);
const dateParts = ["YEAR", "MONTH", "DAY"];

function serialDateParts(value, date1904) {
  const serial = Math.floor(value);
  if (!Number.isFinite(serial) || serial < 0 || serial > (date1904 ? 2957003 : 2958465)) return null;
  if (!date1904 && serial === 60) return [1900, 2, 29];
  if (!date1904 && serial === 0) return [1900, 1, 0];
  const days = serial - Number(!date1904 && serial > 60);
  const date = new Date((date1904 ? excel1904 : excel1900) + days * millisecondsPerDay);
  return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()];
}

function dateSerial(values, date1904) {
  const [year, month, day] = values.map(Math.trunc);
  if (year < 0 || year >= 10000) throw new Error("#NUM!");
  const fullYear = year < 1900 ? year + 1900 : year;
  const monthStart = Date.UTC(fullYear, month - 1, 1);
  const epoch = date1904 ? excel1904 : excel1900;
  const start = (monthStart - epoch) / millisecondsPerDay;
  const leap = Number(!date1904 && monthStart >= Date.UTC(1900, 2, 1));
  const serial = start + leap + day - 1;
  if (!Number.isFinite(serial) || !serialDateParts(serial, date1904)) throw new Error("#NUM!");
  return serial;
}

function isoDateSerial(value, date1904) {
  const iso = typeof value === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!iso) throw new Error("#VALUE!");
  const parts = iso.slice(1).map(Number);
  const [year, month, day] = parts;
  if (year < (date1904 ? 1904 : 1900) || month < 1 || month > 12 || day < 1 || day > 31) throw new Error("#VALUE!");
  const number = dateSerial(parts, date1904);
  if (!serialDateParts(number, date1904).every((part, index) => part === parts[index])) throw new Error("#VALUE!");
  return number;
}

function validDefinedName(name) {
  if (!/^[A-Za-z_][A-Za-z0-9_.]{0,254}$/.test(name) || /^_xlnm\.|^(?:R(?:\d*)C(?:\d*)|R|C|TRUE|FALSE)$/i.test(name)) return false;
  const possibleCell = /^([A-Z]{1,3})([1-9]\d*)$/i.exec(name);
  if (possibleCell) {
    const column = Array.from(possibleCell[1].toUpperCase()).reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0);
    if (column <= 16384 && Number(possibleCell[2]) <= 1048576) return false;
  }
  return true;
}

export function normalizeNamedRange(entry) {
  const name = typeof entry?.name === "string" ? entry.name.trim() : "";
  const sheet = entry?.sheet;
  const cells = typeof entry?.range === "string" ? entry.range.toUpperCase().replaceAll("$", "").trim() : "";
  const match = /^([A-Z])([1-9]\d{0,3})(?::([A-Z])([1-9]\d{0,3}))?$/.exec(cells);
  if (!match || !validDefinedName(name) || typeof sheet !== "string" || !sheet.length || sheet.length > 31) return null;
  const [, first, firstRow, last = first, lastRow = firstRow] = match;
  const start = cellAddress(Math.min(+firstRow, +lastRow) - 1, Math.min(first.charCodeAt(0), last.charCodeAt(0)) - 65);
  const end = cellAddress(Math.max(+firstRow, +lastRow) - 1, Math.max(first.charCodeAt(0), last.charCodeAt(0)) - 65);
  return { name, sheet, range: start === end ? start : start + ":" + end };
}

export function normalizeNamedRanges(entries) {
  const result = new Map();
  for (const item of Array.isArray(entries) ? entries.slice(0, 200) : []) {
    const range = normalizeNamedRange(item);
    if (range && !result.has(range.name.toUpperCase())) result.set(range.name.toUpperCase(), range);
  }
  return [...result.values()];
}

export function calculateWorkbook(sheets, active, date1904 = false, namesInput) {
  const computed = new Map();
  const errors = new Set();
  const visiting = new Set();
  const names = new Map();
  const namedRanges = new Map(normalizeNamedRanges(namesInput).map((range) => [range.name.toUpperCase(), range]));
  for (const [index, sheet] of sheets.entries()) {
    const name = (sheet.name || `Sheet ${index + 1}`).toUpperCase();
    if (!names.has(name)) names.set(name, index);
  }
  const numeric = (value) => {
    if (value === "" || value === emptyReference) return 0;
    if (typeof value === "number") return value;
    if (typeof value === "boolean") return Number(value);
    if (formulaError.test(value)) throw new Error(value);
    if (!numericLiteral.test(value.trim())) throw new Error("#VALUE!");
    const number = Number(value);
    if (!Number.isFinite(number)) throw new Error("#VALUE!");
    return number;
  };
  const valueAt = (sheetIndex, address) => {
    if (sheetIndex === undefined) throw new Error("#REF!");
    const key = `${sheetIndex}:${address}`;
    if (computed.has(key)) return computed.get(key);
    if (visiting.has(key)) throw new Error("#CYCLE!");
    const raw = sheets[sheetIndex].cells[address] ?? "";
    if (!raw.startsWith("=")) {
      if (raw.startsWith("'")) return raw.slice(1);
      if (/^(TRUE|FALSE)$/i.test(raw)) return raw.toUpperCase() === "TRUE";
      return raw;
    }
    visiting.add(key);
    let value;
    try {
      value = evaluateFormula(raw.slice(1), (cell, sheet) => {
        const target = sheet === undefined ? sheetIndex : names.get(sheet.toUpperCase());
        const result = valueAt(target, cell);
        const source = sheets[target].cells[cell] ?? "";
        if (errors.has(`${target}:${cell}`)) throw new Error(result);
        if (!source) return emptyReference;
        if (Number.isFinite(Number(source)) && String(Number(source)) === source) return Number(source);
        return result;
      }, numeric, (cell, sheet) => valueAt(sheet === undefined ? sheetIndex : names.get(sheet.toUpperCase()), cell), date1904, namedRanges);
      if (typeof value === "number" && !Number.isFinite(value)) throw new Error("#DIV/0!");
      if (typeof value === "string" && value.length > 32767) throw new Error("#VALUE!");
    } catch (error) {
      errors.add(key);
      value = formulaError.test(error.message) ? error.message : "#ERROR!";
    } finally {
      visiting.delete(key);
    }
    computed.set(key, value);
    return value;
  };
  const calculate = (address) => valueAt(active, address);
  calculate.recalculateAll = () => {
    computed.clear();
    errors.clear();
    let count = 0;
    for (const [index, sheet] of sheets.entries()) {
      for (const [address, raw] of Object.entries(sheet.cells)) {
        if (!raw.startsWith("=")) continue;
        valueAt(index, address);
        count++;
      }
    }
    return count;
  };
  calculate.isError = (address) => {
    calculate(address);
    return errors.has(`${active}:${address}`);
  };
  return calculate;
}

function evaluateFormula(expression, scalarAt, numeric, valueAt, date1904, namedRanges) {
  const tokens = expression.match(/"(?:[^"]|"")*"|#(?:REF!|DIV\/0!|VALUE!|NUM!|N\/A|NAME\?|NULL!)|(?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!\$?[A-Za-z]\$?\d+|\$?[A-Za-z]\$?\d+(?![\w.])|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[A-Za-z_][\w.]*|<=|>=|<>|[^\s]/gi) ?? [];
  if (tokens.length > 200) throw new Error("Formula is too long.");
  let index = 0;
  const take = (token) => tokens[index] === token && Boolean(++index);
  function reference(token = "") {
    const separator = token.lastIndexOf("!");
    const address = token.slice(separator + 1).replaceAll("$", "").toUpperCase();
    if (!/^[A-Z](?:[1-9]\d{0,3})$/.test(address)) return null;
    const sheet = separator < 0 ? undefined : token.slice(0, separator).replace(/^'|'$/g, "").replaceAll("''", "'");
    return { address, sheet };
  }
  function readRange() {
    const named = namedRanges.get(tokens[index]?.toUpperCase());
    if (named) {
      index++;
      const [first, last = first] = named.range.split(":");
      return bounds({ address: first, sheet: named.sheet }, { address: last });
    }
    const start = reference(tokens[index]);
    if (!start) throw new Error("#REF!");
    index++;
    const end = take(":") ? reference(tokens[index++]) : start;
    if (!end || (end.sheet && end.sheet.toUpperCase() !== start.sheet?.toUpperCase())) throw new Error("#REF!");
    return bounds(start, end);
  }
  function bounds(start, end) {
    const rows = [start, end].map(({ address }) => Number(address.slice(1)) - 1);
    const columns = [start, end].map(({ address }) => address.charCodeAt(0) - 65);
    return {
      sheet: start.sheet,
      top: Math.min(...rows), bottom: Math.max(...rows),
      left: Math.min(...columns), right: Math.max(...columns),
    };
  }
  function readLookup(horizontal) {
    const key = comparison();
    if (!take(",")) throw new Error("#VALUE!");
    const range = readRange();
    if (!take(",")) throw new Error("#VALUE!");
    const position = comparison();
    const matchMode = take(",") ? comparison() : () => true;
    if (!take(")")) throw new Error("#VALUE!");
    return () => {
      const resultOffset = Math.trunc(numeric(position())) - 1;
      if (resultOffset < 0 || !Number.isFinite(resultOffset)) throw new Error("#VALUE!");
      const { left, right, top, bottom, sheet } = range;
      if (resultOffset > (horizontal ? bottom - top : right - left)) throw new Error("#REF!");
      const sought = key();
      const approximate = logicalValue(matchMode());
      const matchesText = !approximate && typeof sought === "string" ? lookupPattern(sought) : null;
      let found = -1;
      const last = horizontal ? right : bottom;
      for (let index = horizontal ? left : top; index <= last; index++) {
        const candidate = scalarAt(horizontal ? cellAddress(top, index) : cellAddress(index, left), sheet);
        if (candidate === emptyReference) continue;
        if (approximate) {
          if (typeof candidate !== typeof sought) continue;
          if (compareFormulaValues(candidate, sought) > 0) break;
          found = index;
        } else if (matchesText ? matchesText(candidate) : compareFormulaValues(candidate, sought) === 0) {
          found = index;
          break;
        }
      }
      if (found < 0) throw new Error("#N/A");
      return scalarAt(horizontal ? cellAddress(top + resultOffset, found) : cellAddress(found, left + resultOffset), sheet);
    };
  }
  function term() {
    if (tokens[index] === "-" || tokens[index] === "+") {
      const sign = tokens[index++] === "-" ? -1 : 1;
      const operand = term();
      return () => sign * numeric(operand());
    }
    if (take("(")) {
      const value = comparison();
      if (!take(")")) throw new Error("Unclosed parenthesis.");
      return value;
    }
    const source = tokens[index++];
    const token = source?.toUpperCase();
    const named = namedRanges.get(token);
    if (named && tokens[index] !== "(") {
      return () => {
        if (named.range.includes(":")) throw new Error("#VALUE!");
        return scalarAt(named.range, named.sheet);
      };
    }
    if (formulaError.test(token)) {
      if (token === "#REF!" && take(":") && !reference(tokens[index++])) throw new Error("#REF!");
      return () => { throw new Error(token); };
    }
    if (source?.length >= 2 && source.startsWith('"')) return () => source.slice(1, -1).replaceAll('""', '"');
    const cell = reference(source);
    if (cell) return () => scalarAt(cell.address, cell.sheet);
    if (/^(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?$/.test(token)) return () => Number(token);
    if (token === "TRUE" || token === "FALSE") {
      if (take("(") && !take(")")) throw new Error("#VALUE!");
      return () => token === "TRUE";
    }
    if (!take("(")) {
      if (!/^[A-Z_][\w.]*$/.test(token)) throw new Error("Unexpected formula token.");
      return () => { throw new Error("#NAME?"); };
    }
    if (token === "VLOOKUP" || token === "HLOOKUP") return readLookup(token === "HLOOKUP");
    if (token === "XLOOKUP" || token === "_XLFN.XLOOKUP") {
      const lookup = comparison();
      if (!take(",")) throw new Error("#VALUE!");
      const keys = readRange();
      if (!take(",")) throw new Error("#VALUE!");
      const results = readRange();
      const options = [() => { throw new Error("#N/A"); }, () => 0, () => 1];
      for (let option = 0; option < options.length && take(","); option++) {
        if (![",", ")"].includes(tokens[index])) options[option] = comparison();
      }
      if (!take(")")) throw new Error("#VALUE!");
      return () => {
        const height = keys.bottom - keys.top;
        const width = keys.right - keys.left;
        if ((height && width) || height !== results.bottom - results.top || width !== results.right - results.left) {
          throw new Error("#VALUE!");
        }
        const sought = lookup();
        const mode = numeric(options[1]());
        const direction = numeric(options[2]());
        if (![0, -1, 1, 2].includes(mode) || ![1, -1, 2, -2].includes(direction)) throw new Error("#VALUE!");
        const matchesText = mode === 2 && typeof sought === "string" ? lookupPattern(sought) : null;
        const last = height + width;
        let found = -1;
        const keyAt = (offset) => {
          const row = height ? offset : 0;
          const column = width ? offset : 0;
          return scalarAt(cellAddress(keys.top + row, keys.left + column), keys.sheet);
        };
        if (Math.abs(direction) === 2) {
          if (mode === 2) throw new Error("#VALUE!");
          let low = 0;
          let high = last;
          while (low <= high) {
            const middle = Math.floor((low + high) / 2);
            const offset = direction > 0 ? middle : last - middle;
            const candidate = keyAt(offset);
            const order = compareFormulaValues(candidate, sought);
            if (order === 0) {
              found = offset;
              break;
            }
            if (order === mode && typeof candidate === typeof sought) found = offset;
            if (order < 0) low = middle + 1;
            else high = middle - 1;
          }
        } else {
          let best;
          for (let offset = direction === 1 ? 0 : last; offset >= 0 && offset <= last; offset += direction) {
            const candidate = keyAt(offset);
            const order = compareFormulaValues(candidate, sought);
            if (matchesText ? matchesText(candidate) : order === 0) {
              found = offset;
              break;
            }
            if ((mode === -1 || mode === 1) && typeof candidate === typeof sought && order === mode &&
                (found < 0 || compareFormulaValues(candidate, best) === -mode)) {
              best = candidate;
              found = offset;
            }
          }
        }
        if (found < 0) return options[0]();
        return scalarAt(cellAddress(results.top + (height ? found : 0), results.left + (width ? found : 0)), results.sheet);
      };
    }
    if (token === "INDEX") {
      const range = readRange();
      if (!take(",")) throw new Error("#VALUE!");
      const rowNumber = comparison();
      const columnNumber = take(",") ? comparison() : () => 1;
      if (!take(")")) throw new Error("#VALUE!");
      return () => {
        const row = Math.trunc(numeric(rowNumber())) - 1;
        const column = Math.trunc(numeric(columnNumber())) - 1;
        if (row < 0 || column < 0 || range.top + row > range.bottom || range.left + column > range.right) throw new Error("#REF!");
        return scalarAt(cellAddress(range.top + row, range.left + column), range.sheet);
      };
    }
    if (token === "MATCH") {
      const lookup = comparison();
      if (!take(",")) throw new Error("#VALUE!");
      const { top, bottom, left, right, sheet } = readRange();
      const matchType = take(",") ? comparison() : () => 1;
      if (!take(")")) throw new Error("#VALUE!");
      return () => {
        if (top !== bottom && left !== right) throw new Error("#N/A");
        const sought = lookup();
        const mode = numeric(matchType());
        if (![0, 1, -1].includes(mode)) throw new Error("#N/A");
        const matchesText = mode === 0 && typeof sought === "string" ? lookupPattern(sought) : null;
        let found = 0;
        for (let offset = 0; offset <= bottom - top + right - left; offset++) {
          const address = cellAddress(top + (left === right ? offset : 0), left + (top === bottom ? offset : 0));
          const candidate = scalarAt(address, sheet);
          if (candidate === emptyReference) continue;
          const order = compareFormulaValues(candidate, sought);
          if (mode === 0) {
            if (matchesText ? matchesText(candidate) : order === 0) return offset + 1;
          } else if (typeof candidate === typeof sought) {
            if (order * mode > 0) break;
            found = offset + 1;
          }
        }
        if (!found) throw new Error("#N/A");
        return found;
      };
    }
    if (token === "DATEVALUE") {
      const text = comparison();
      if (!take(")")) throw new Error("#VALUE!");
      return () => isoDateSerial(text(), date1904);
    }
    if (token === "DAYS") {
      const end = comparison();
      if (!take(",")) throw new Error("#VALUE!");
      const start = comparison();
      if (!take(")")) throw new Error("#VALUE!");
      const serial = (value) => {
        if (typeof value === "string") return isoDateSerial(value, date1904);
        const number = numeric(value);
        if (!serialDateParts(number, date1904)) throw new Error("#NUM!");
        return number;
      };
      return () => serial(end()) - serial(start());
    }
    if (token === "EDATE" || token === "EOMONTH") {
      const start = comparison();
      if (!take(",")) throw new Error("#VALUE!");
      const months = comparison();
      if (!take(")")) throw new Error("#VALUE!");
      return () => {
        const parts = serialDateParts(numeric(start()), date1904);
        if (!parts) throw new Error("#NUM!");
        const [year, month, day] = parts;
        const offset = month - 1 + Math.trunc(numeric(months()));
        const targetYear = year + Math.floor(offset / 12);
        const targetMonth = ((offset % 12) + 12) % 12 + 1;
        if (targetYear < (date1904 ? 1904 : 1900) || targetYear > 9999) throw new Error("#NUM!");
        const lastDay = !date1904 && targetYear === 1900 && targetMonth === 2
          ? 29 : new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
        const targetDay = token === "EOMONTH" ? lastDay : Math.min(day, lastDay);
        return dateSerial([targetYear, targetMonth, targetDay], date1904);
      };
    }
    if (/^(COUNT|SUM|AVERAGE)IFS?$|^(?:_XLFN\.)?(MIN|MAX)IFS$/.test(token)) {
      const multiple = token.endsWith("S");
      const countOnly = token.startsWith("COUNT");
      const average = token.startsWith("AVERAGE");
      const minimum = token.endsWith("MINIFS");
      const maximum = token.endsWith("MAXIFS");
      let results;
      if (multiple && !countOnly) {
        results = readRange();
        if (!take(",")) throw new Error("#VALUE!");
      }
      const criteria = [];
      do {
        const range = readRange();
        if (!take(",")) throw new Error("#VALUE!");
        criteria.push({ range, criterion: comparison() });
      } while (multiple && take(","));
      const [{ range }] = criteria;
      if (!results) results = !multiple && !countOnly && take(",") ? readRange() : range;
      if (!take(")")) throw new Error("#VALUE!");
      return () => {
        const height = range.bottom - range.top;
        const width = range.right - range.left;
        const sameSize = (area) => area.bottom - area.top === height && area.right - area.left === width;
        if (multiple && (!sameSize(results) || !criteria.every(item => sameSize(item.range)))) throw new Error("#VALUE!");
        const predicates = criteria.map(({ range: area, criterion }) => {
          const raw = criterion();
          const [, operator = "=", operand] = typeof raw === "string"
            ? /^(<=|>=|<>|=|<|>)?([\s\S]*)$/.exec(raw) : [];
          const sought = operand !== undefined && numericLiteral.test(operand.trim()) ? Number(operand) : operand ?? raw;
          const pattern = typeof sought === "string" && ["=", "<>"].includes(operator) ? lookupPattern(sought) : null;
          return (row, column) => {
            const value = scalarAt(cellAddress(area.top + row, area.left + column), area.sheet);
            return pattern ? pattern(value === emptyReference && sought === "" ? "" : value) === (operator === "=")
              : comparisons[operator](value, sought);
          };
        });
        let count = 0;
        let total = 0;
        if (results.top + height >= maxRows || results.left + width >= maxColumns) throw new Error("#REF!");
        for (let row = 0; row <= height; row++) {
          for (let column = 0; column <= width; column++) {
            if (!predicates.every(matches => matches(row, column))) continue;
            if (countOnly) {
              count++;
            } else {
              const value = scalarAt(cellAddress(results.top + row, results.left + column), results.sheet);
              if (typeof value !== "number") continue;
              if (minimum) total = count ? Math.min(total, value) : value;
              else if (maximum) total = count ? Math.max(total, value) : value;
              else total += value;
              count++;
            }
          }
        }
        if (average && !count) throw new Error("#DIV/0!");
        return countOnly ? count : average ? total / count : total;
      };
    }
    if (token === "DATE" || dateParts.includes(token)) {
      const values = [comparison()];
      while (take(",")) values.push(comparison());
      if (!take(")") || values.length !== (token === "DATE" ? 3 : 1)) throw new Error("#VALUE!");
      return () => {
        const numbers = values.map((value) => numeric(value()));
        if (token === "DATE") return dateSerial(numbers, date1904);
        const parts = serialDateParts(numbers[0], date1904);
        if (!parts) throw new Error("#NUM!");
        return parts[dateParts.indexOf(token)];
      };
    }
    if (token === "IFERROR" || token === "IFNA") {
      const value = comparison();
      if (!take(",")) throw new Error("#VALUE!");
      const fallback = comparison();
      if (!take(")")) throw new Error("#VALUE!");
      return () => {
        try {
          return value();
        } catch (error) {
          if (error.message === "#N/A" ||
              (token === "IFERROR" && formulaError.test(error.message) && error.message !== "#CYCLE!")) {
            return fallback();
          }
          throw error;
        }
      };
    }
    if (token === "NA") {
      if (!take(")")) throw new Error("#VALUE!");
      return () => { throw new Error("#N/A"); };
    }
    if (["ISERROR", "ISERR", "ISNA", "ISBLANK", "ISNUMBER", "ISTEXT", "ISLOGICAL"].includes(token)) {
      const value = comparison();
      if (!take(")")) throw new Error("#VALUE!");
      return () => {
        try {
          const result = value();
          if (token === "ISBLANK") return result === emptyReference;
          if (token === "ISNUMBER") return typeof result === "number";
          if (token === "ISTEXT") return typeof result === "string";
          if (token === "ISLOGICAL") return typeof result === "boolean";
          return false;
        } catch (error) {
          if (!formulaError.test(error.message) || error.message === "#CYCLE!") throw error;
          if (token === "ISERROR") return true;
          if (token === "ISNA") return error.message === "#N/A";
          return token === "ISERR" && error.message !== "#N/A";
        }
      };
    }
    if (token === "IF") {
      const condition = comparison();
      if (!take(",")) throw new Error("#VALUE!");
      const yes = comparison();
      const no = take(",") ? comparison() : () => false;
      if (!take(")")) throw new Error("#VALUE!");
      return () => logicalValue(condition()) ? yes() : no();
    }
    if (token === "NOT") {
      const value = comparison();
      if (!take(")")) throw new Error("#VALUE!");
      return () => !logicalValue(value());
    }
    if (textFunctions.has(token)) {
      const value = comparison();
      if (!take(")")) throw new Error("#VALUE!");
      return () => textFunctions.get(token)(formulaText(value()));
    }
    if (["LEFT", "RIGHT", "MID"].includes(token)) {
      const text = comparison();
      const first = take(",") ? comparison() : () => 1;
      const length = token === "MID" && take(",") ? comparison() : null;
      if (!take(")") || (token === "MID" && !length)) throw new Error("#VALUE!");
      return () => {
        const value = formulaText(text());
        const offset = Math.trunc(numeric(first()));
        const count = length ? Math.trunc(numeric(length())) : offset;
        if (count < 0 || (token === "MID" && offset < 1)) throw new Error("#VALUE!");
        if (token === "MID") return value.slice(offset - 1, offset - 1 + count);
        return token === "LEFT" ? value.slice(0, count) : value.slice(Math.max(0, value.length - count));
      };
    }
    if (!["SUM", "AVERAGE", "MIN", "MAX", "COUNT", "MEDIAN", "PRODUCT", "ABS", "INT", "ROUND", "ROUNDUP", "ROUNDDOWN", "TRUNC", "MOD"].includes(token)) {
      if (!/^[A-Z_][\w.]*$/.test(token)) throw new Error("Unexpected formula token.");
      let depth = 1;
      while (depth && index < tokens.length) {
        const next = tokens[index++];
        if (next === "(") depth++;
        if (next === ")") depth--;
      }
      if (depth) throw new Error("Unclosed function.");
      return () => { throw new Error("#NAME?"); };
    }
    const scalar = ["ABS", "INT", "ROUND", "ROUNDUP", "ROUNDDOWN", "TRUNC", "MOD"].includes(token);
    const numericReferencesOnly = token === "MEDIAN" || token === "PRODUCT";
    const argumentsFor = [];
    do {
      const start = reference(tokens[index]);
      const namedRange = !scalar && namedRanges.has(tokens[index]?.toUpperCase()) && [",", ")"].includes(tokens[index + 1]);
      if ((start && tokens[index + 1] === ":") || namedRange) {
        if (scalar) throw new Error("#VALUE!");
        const { top, bottom, left, right, sheet } = readRange();
        argumentsFor.push(() => {
          const values = [];
          for (let row = top; row <= bottom; row++) {
            for (let column = left; column <= right; column++) {
              const address = cellAddress(row, column);
              const value = numericReferencesOnly ? scalarAt(address, sheet) : valueAt(address, sheet);
              if (numericReferencesOnly && typeof value !== "number") continue;
              if (value === "" || typeof value === "boolean") continue;
              if (token === "COUNT" && (!numericLiteral.test(String(value).trim()) || !Number.isFinite(Number(value)))) continue;
              values.push(numeric(value));
            }
          }
          return values;
        });
      } else if ((token === "COUNT" || numericReferencesOnly) && start && [",", ")"].includes(tokens[index + 1])) {
        index++;
        argumentsFor.push(() => {
          if (numericReferencesOnly) {
            const value = scalarAt(start.address, start.sheet);
            return typeof value === "number" ? [value] : [];
          }
          const value = valueAt(start.address, start.sheet);
          return numericLiteral.test(String(value).trim()) && Number.isFinite(Number(value)) ? [numeric(value)] : [];
        });
      } else {
        const value = comparison();
        argumentsFor.push(() => [numeric(value())]);
      }
    } while (take(","));
    if (!take(")")) throw new Error("Unclosed function.");
    return () => calculateNumericFunction(token, argumentsFor.flatMap((argument) => argument()), scalar);
  }
  function calculateNumericFunction(token, values, scalar) {
    if (token === "COUNT") return values.length;
    if (token === "ABS" && values.length === 1) return Math.abs(values[0]);
    if (token === "INT" && values.length === 1) return Math.floor(values[0]);
    if (token === "MOD" && values.length === 2) {
      const [number, divisor] = values;
      return number - divisor * Math.floor(number / divisor);
    }
    if ((["ROUND", "ROUNDUP", "ROUNDDOWN", "TRUNC"].includes(token) && values.length === 2) ||
        (token === "TRUNC" && values.length === 1)) {
      const [number, places = 0] = values;
      const digits = Math.trunc(places);
      if (digits > 308) return number;
      if (digits < -308) return 0;
      const [coefficient, exponent = 0] = Math.abs(number).toString().split("e");
      const scaled = Number(`${coefficient}e${Number(exponent) + digits}`);
      if (!Number.isFinite(scaled)) return number;
      const round = token === "ROUNDUP" ? Math.ceil : token === "ROUND" ? Math.round : Math.floor;
      const magnitude = scaled === 0 && number !== 0 && token === "ROUNDUP" ? 1 : round(scaled);
      const [rounded, roundedExponent = 0] = magnitude.toString().split("e");
      return Math.sign(number) * Number(`${rounded}e${Number(roundedExponent) - digits}`);
    }
    if (scalar) throw new Error("#VALUE!");
    if (token === "MIN") return values.length ? Math.min(...values) : 0;
    if (token === "MAX") return values.length ? Math.max(...values) : 0;
    if (token === "PRODUCT") {
      if (!values.length || values.includes(0)) return 0;
      const result = values.reduce((product, value) => product * value, 1);
      if (!Number.isFinite(result)) throw new Error("#NUM!");
      return result;
    }
    if (token === "MEDIAN") {
      if (!values.length) throw new Error("#NUM!");
      values.sort((a, b) => a - b);
      const middle = Math.floor(values.length / 2);
      return values.length % 2 ? values[middle] : values[middle - 1] / 2 + values[middle] / 2;
    }
    const total = values.reduce((result, value) => result + value, 0);
    return token === "AVERAGE" ? total / values.length : total;
  }
  function binary(parseOperand, operators) {
    let value = parseOperand();
    while (Object.hasOwn(operators, tokens[index])) {
      const operator = tokens[index++];
      const left = value;
      const right = parseOperand();
      value = () => operators[operator](left(), right());
    }
    return value;
  }
  const products = {
    "*": (left, right) => numeric(left) * numeric(right),
    "/": (left, right) => {
      const divisor = numeric(right);
      if (!divisor) throw new Error("#DIV/0!");
      return numeric(left) / divisor;
    },
  };
  const sums = {
    "+": (left, right) => numeric(left) + numeric(right),
    "-": (left, right) => numeric(left) - numeric(right),
  };
  const joins = { "&": (left, right) => {
    const result = formulaText(left) + formulaText(right);
    if (result.length > 32767) throw new Error("#VALUE!");
    return result;
  } };
  const comparisons = {
    "=": (left, right) => compareFormulaValues(left, right) === 0,
    "<>": (left, right) => compareFormulaValues(left, right) !== 0,
    "<": (left, right) => compareFormulaValues(left, right) < 0,
    ">": (left, right) => compareFormulaValues(left, right) > 0,
    "<=": (left, right) => compareFormulaValues(left, right) <= 0,
    ">=": (left, right) => compareFormulaValues(left, right) >= 0,
  };
  function product() {
    return binary(term, products);
  }
  function sum() {
    return binary(product, sums);
  }
  function concatenate() {
    return binary(sum, joins);
  }
  function comparison() {
    return binary(concatenate, comparisons);
  }
  const evaluate = comparison();
  if (index !== tokens.length) throw new Error("Unexpected formula tokens.");
  const value = evaluate();
  return value === emptyReference ? 0 : value;
}

export function toCsv(cells, valueAt = calculateSheet(cells)) {
  const addresses = Object.keys(cells);
  if (!addresses.length) return "";
  const rows = Math.max(...addresses.map((address) => +address.slice(1)));
  const columns = Math.max(...addresses.map((address) => address.charCodeAt(0) - 64));
  return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => {
    const value = valueAt(cellAddress(row, column));
    const text = typeof value === "string" && /^\s*[=+@-]/.test(value) && !numericLiteral.test(value.trim())
      ? "'" + value : formulaText(value);
    return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
  }).join(",")).join("\r\n");
}
