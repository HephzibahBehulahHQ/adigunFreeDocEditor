import { calculateWorkbook, cellAddress, conditionalColors, hiddenFilterRows, maxCellLength, maxColumns, maxRows, normalizeCellLink, normalizeCellStyle, normalizeConditionalRule, normalizeNamedRanges, normalizeHiddenIndices, normalizeFreezeCount, normalizeSheetSizes, sheetSizeLimits, normalizePrintSettings, normalizeSheetProtection, normalizeWorkbookProtection, numberFormats, protectionCredentials, workbookProtectionCredentials, parseSheetFilter, validationOptions } from "./sheet-model.js";
import { readWorksheetChart, writeWorksheetChart } from "./sheet-chart-xlsx.js";
import { readWorksheetPivot, writeWorksheetPivot } from "./sheet-pivot-xlsx.js";
import { readWorksheetNotes, writeWorksheetNotes } from "./sheet-notes-xlsx.js";
import { normalizeSheetTable, normalizeSheetTables, sheetTableHeaders, sheetTablesOverlap, shiftCellFormula } from "./sheet-model.js";

const mainNs = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const officeNs = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packageNs = "http://schemas.openxmlformats.org/package/2006/relationships";
const contentNs = "http://schemas.openxmlformats.org/package/2006/content-types";
const xmlHead = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const worksheetType = "application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml";
const workbookType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml";
export const xlsxMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const styleNames = Object.keys(numberFormats);
const conditionNames = Object.keys(conditionalColors);

function xml(value) {
  return String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]);
}

function protectionAttributes(protection) {
  return Object.entries(protection).map(([name, value]) =>
    ` ${name}="${typeof value === "boolean" ? Number(value) : xml(value)}"`).join("");
}

function readProtection(node, credentials, normalize) {
  if (!node) return null;
  const attributes = Array.from(node.attributes, ({ name, value }) =>
    [name, credentials.includes(name) ? value : { "1": true, true: true, "0": false, false: false }[value]]);
  return normalize(Object.fromEntries(attributes));
}

function createStyleBook() {
  const fonts = [];
  const fills = [];
  const borders = [];
  const cellFormats = [];
  function indexOf(store, value) {
    const index = store.indexOf(value);
    if (index >= 0) return index;
    return store.push(value) - 1;
  }
  function indexFor(formatName, appearance, unlocked) {
    const style = normalizeCellStyle(appearance);
    const font = indexOf(fonts, `<font>${style.bold ? "<b/>" : ""}${style.italic ? "<i/>" : ""}${style.underline ? "<u/>" : ""}<sz val="${style.size || 11}"/>${style.color ? `<color rgb="FF${style.color}"/>` : ""}<name val="${style.font || "Calibri"}"/></font>`);
    const fill = style.fill ? indexOf(fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${style.fill}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const border = style.border ? indexOf(borders, "<border>" + ["left", "right", "top", "bottom"].map((side) => `<${side} style="thin"><color rgb="FF75839C"/></${side}>`).join("") + "</border>") : 0;
    const number = numberFormats[formatName] || 0;
    if (!font && !fill && !border && !number && !style.align && !unlocked) return 0;
    const flags = [font && 'applyFont="1"', fill && 'applyFill="1"', border && 'applyBorder="1"',
      number && 'applyNumberFormat="1"', style.align && 'applyAlignment="1"', unlocked && 'applyProtection="1"'].filter(Boolean).join(" ");
    const start = `<xf numFmtId="${number}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" ${flags}`;
    const alignment = style.align ? `<alignment horizontal="${style.align}"/>` : "";
    const protection = unlocked ? '<protection locked="0"/>' : "";
    return indexOf(cellFormats, alignment || protection ? `${start}>${alignment}${protection}</xf>` : `${start}/>`);
  }
  fills.push('<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>');
  borders.push("<border/>");
  cellFormats.push('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
  indexFor("general");
  function markup(includeConditions) {
    const collection = (tag, items) => `<${tag} count="${items.length}">${items.join("")}</${tag}>`;
    const differential = includeConditions ? collection("dxfs", conditionNames.map((name) =>
      `<dxf><fill><patternFill patternType="solid"><fgColor rgb="FF${conditionalColors[name]}"/><bgColor rgb="FF${conditionalColors[name]}"/></patternFill></fill></dxf>`)) : "";
    return `<styleSheet xmlns="${mainNs}">${collection("fonts", fonts)}${collection("fills", fills)}${collection("borders", borders)}
      ${collection("cellStyleXfs", ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>'])}
      ${collection("cellXfs", cellFormats)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>${differential}</styleSheet>`;
  }
  return { indexFor, markup, hasCellStyles: () => cellFormats.length > 1 };
}

function makeWorksheet({ cells, formats = {}, styles = {}, unlockedCells = {}, freezeFirstRow, freezeFirstColumn, frozenRows, frozenColumns, zoomPercent, hideHeadings, hideGridlines, hiddenRows, hiddenColumns, rowHeights = {}, columnWidths = {}, validation = {}, filter, chart: sheetChart, conditionalRule, print, protection }, valueAt, styleBook, links, nativeTables) {
  const rows = new Map();
  for (const address of new Set([...Object.keys(cells), ...Object.keys(formats), ...Object.keys(styles), ...Object.keys(unlockedCells)])) {
    const raw = cells[address] ?? "";
    const row = Number(address.slice(1));
    if (!rows.has(row)) rows.set(row, []);
    const value = valueAt(address);
    let markup;
    if (raw.startsWith("=")) {
      const error = valueAt.isError(address);
      const nativeError = error && ["#REF!", "#DIV/0!", "#VALUE!", "#NUM!", "#N/A", "#NAME?", "#NULL!"].includes(value);
      const logical = typeof value === "boolean";
      const type = nativeError ? ' t="e"' : logical ? ' t="b"' : !error && typeof value === "string" ? ' t="str"' : "";
      const cached = logical ? String(Number(value)) : xml(String(value));
      const cache = !error || nativeError ? `<v>${cached}</v>` : "";
      const formula = raw.slice(1).replace(/"(?:[^"]|"")*"|'(?:[^']|'')+'|(?<![\w.])(?:XLOOKUP|MINIFS|MAXIFS)(?=\s*\()/gi,
        token => /^[A-Za-z]/.test(token) ? "_xlfn." + token.toUpperCase() : token);
      markup = `<c r="${address}"${type}><f>${xml(formula)}</f>${cache}</c>`;
    } else if (typeof value === "boolean") {
      markup = `<c r="${address}" t="b"><v>${Number(value)}</v></c>`;
    } else if (raw.trim() && Number.isFinite(Number(raw)) && String(Number(raw)) === raw) {
      markup = `<c r="${address}"><v>${raw}</v></c>`;
    } else {
      const text = raw.startsWith("'") ? raw.slice(1) : raw;
      markup = `<c r="${address}" t="inlineStr"><is><t xml:space="preserve">${xml(text)}</t></is></c>`;
    }
    const style = styleBook.indexFor(formats[address], styles[address], unlockedCells[address] === true);
    if (style > 0) markup = markup.replace("<c ", `<c s="${style}" `);
    rows.get(row).push({ address, markup });
  }
  const hidden = hiddenFilterRows(filter, valueAt);
  for (const row of normalizeHiddenIndices(hiddenRows)) hidden.add(row);
  const heights = normalizeSheetSizes(rowHeights, maxRows, sheetSizeLimits.row);
  for (const row of Object.keys(heights).map(Number)) if (!rows.has(row)) rows.set(row, []);
  for (const row of hidden) if (!rows.has(row)) rows.set(row, []);
  const data = [...rows].sort(([a], [b]) => a - b).map(([row, cellsInRow]) =>
    `<row r="${row}"${hidden.has(row) ? ' hidden="1"' : ""}${heights[row] ? ` ht="${heights[row] * 0.75}" customHeight="1"` : ""}>${cellsInRow.sort((a, b) => a.address.localeCompare(b.address)).map((cell) => cell.markup).join("")}</row>`).join("");
  const rowSplit = normalizeFreezeCount(frozenRows, maxRows) ?? Number(Boolean(freezeFirstRow));
  const columnSplit = normalizeFreezeCount(frozenColumns, maxColumns) ?? Number(Boolean(freezeFirstColumn));
  const firstScrollable = cellAddress(rowSplit, columnSplit);
  const activePane = rowSplit ? (columnSplit ? "bottomRight" : "bottomLeft") : "topRight";
  const splits = (columnSplit ? ' xSplit="' + columnSplit + '"' : "") + (rowSplit ? ' ySplit="' + rowSplit + '"' : "");
  const zoom = Number.isInteger(zoomPercent) && zoomPercent >= 50 && zoomPercent <= 200 && zoomPercent !== 100 ? ` zoomScale="${zoomPercent}"` : "";
  const panes = splits ? `<pane${splits} topLeftCell="${firstScrollable}" activePane="${activePane}" state="frozen"/><selection pane="${activePane}" activeCell="${firstScrollable}" sqref="${firstScrollable}"/>` : "";
  const hiddenCols = new Set(normalizeHiddenIndices(hiddenColumns, maxColumns));
  const widths = normalizeSheetSizes(columnWidths, maxColumns, sheetSizeLimits.column);
  const columns = [...new Set([...hiddenCols, ...Object.keys(widths).map(Number)])].sort((a, b) => a - b);
  const columnMarkup = columns.length ? `<cols>${columns.map((column) => {
    const width = widths[column] ? ` width="${((widths[column] - 5) / 7).toFixed(4)}" customWidth="1"` : "";
    return `<col min="${column}" max="${column}"${hiddenCols.has(column) ? ' hidden="1"' : ""}${width}/>`;
  }).join("")}</cols>` : "";
  const visibility = (hideHeadings ? ' showRowColHeaders="0"' : "") + (hideGridlines ? ' showGridLines="0"' : "");
  const views = panes || zoom || visibility ? `<sheetViews><sheetView workbookViewId="0"${zoom}${visibility}>${panes}</sheetView></sheetViews>` : "";
  const lists = new Map();
  for (const [address, options] of Object.entries(validation)) {
    const list = options.join(",");
    if (!lists.has(list)) lists.set(list, []);
    lists.get(list).push(address);
  }
  const rules = [...lists].map(([list, addresses]) =>
    `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${addresses.join(" ")}"><formula1>"${xml(list)}"</formula1></dataValidation>`).join("");
  const validations = rules ? `<dataValidations count="${lists.size}">${rules}</dataValidations>` : "";
  const filterMarkup = filter && !nativeTables.some((table) => table.range === filter.range)
    ? `<autoFilter ref="${filter.range}"><filterColumn colId="${filter.column.charCodeAt(0) - filter.range.charCodeAt(0)}"><filters><filter val="${xml(filter.value)}"/></filters></filterColumn></autoFilter>`
    : "";
  const drawing = sheetChart ? '<drawing r:id="rId1"/>' : "";
  const hyperlinks = links.length ? `<hyperlinks>${links.map(([address, url], index) => url.startsWith("#")
    ? `<hyperlink ref="${address}" location="${xml(url.slice(1))}"/>`
    : `<hyperlink ref="${address}" r:id="rIdLink${index + 1}"/>`).join("")}</hyperlinks>` : "";
  const relationship = nativeTables.length || sheetChart || links.some(([, url]) => !url.startsWith("#")) ? ` xmlns:r="${officeNs}"` : "";
  const condition = normalizeConditionalRule(conditionalRule);
  const conditional = condition
    ? `<conditionalFormatting sqref="${condition.range}"><cfRule type="cellIs" dxfId="${conditionNames.indexOf(condition.color)}" priority="1" operator="${condition.operator}"><formula>${condition.threshold}</formula></cfRule></conditionalFormatting>`
    : "";
  const settings = normalizePrintSettings(print);
  const marginAttributes = Object.entries(settings.margins)
    .map(([side, millimeters]) => `${side}="${(millimeters / 25.4).toFixed(4)}"`).join(" ");
  const scaling = settings.scale === "fit" ? 'fitToWidth="1" fitToHeight="0"' : `scale="${settings.scale}"`;
  const pageOptions = print
    ? `<printOptions gridLines="${settings.grid ? 1 : 0}"/><pageMargins ${marginAttributes} header="${Math.min(.25, settings.margins.top / 25.4).toFixed(4)}" footer="${Math.min(.25, settings.margins.bottom / 25.4).toFixed(4)}"/><pageSetup paperSize="${settings.paper === "letter" ? 1 : 9}" orientation="${settings.orientation}" ${scaling}/>`
    : "";
  const pageProperties = print && settings.scale === "fit" ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : "";
  const protectedSheet = normalizeSheetProtection(protection);
  const protectionMarkup = protectedSheet
    ? `<sheetProtection sheet="1"${protectionAttributes(protectedSheet)}/>`
    : "";
  const tables = nativeTables.length ? `<tableParts count="${nativeTables.length}">${nativeTables.map(({ part }) => `<tablePart r:id="rIdTable${part}"/>`).join("")}</tableParts>` : "";
  return `<worksheet xmlns="${mainNs}"${relationship}>${pageProperties}${views}${columnMarkup}<sheetData>${data}</sheetData>${protectionMarkup}${filterMarkup}${conditional}${validations}${hyperlinks}${pageOptions}${drawing}${tables}</worksheet>`;
}

function readFilter(worksheet) {
  const autoFilter = worksheet.getElementsByTagNameNS(mainNs, "autoFilter")[0];
  if (!autoFilter || autoFilter.children.length !== 1) return null;
  const range = autoFilter.getAttribute("ref") ?? "";
  const filterColumn = autoFilter.firstElementChild;
  const offset = filterColumn.getAttribute("colId") ?? "";
  const filters = filterColumn.firstElementChild;
  if (!/^\d{1,2}$/.test(offset) || filters?.localName !== "filters" || filters.children.length !== 1 ||
    filters.firstElementChild.localName !== "filter" || ["1", "true"].includes(filters.getAttribute("blank"))) return null;
  const column = String.fromCharCode(range.charCodeAt(0) + Number(offset));
  return parseSheetFilter({ range, column, value: filters.firstElementChild.getAttribute("val") });
}

function readValidation(worksheet) {
  const validation = {};
  let visited = 0;
  for (const rule of worksheet.getElementsByTagNameNS(mainNs, "dataValidation")) {
    if (rule.getAttribute("type") !== "list") continue;
    const formula = rule.getElementsByTagNameNS(mainNs, "formula1")[0]?.textContent ?? "";
    if (!/^"[^"]+"$/.test(formula)) continue;
    const options = validationOptions(formula.slice(1, -1).split(","));
    if (!options.length) continue;
    for (const address of (rule.getAttribute("sqref") ?? "").split(/\s+/)) {
      const match = /^([A-Z])([1-9]\d{0,3})(?::([A-Z])([1-9]\d{0,3}))?$/.exec(address);
      if (!match) continue;
      const [, firstColumn, firstRow, lastColumn = firstColumn, lastRow = firstRow] = match;
      for (let row = Number(firstRow) - 1; row < Number(lastRow); row++) {
        for (let column = firstColumn.charCodeAt(0) - 65; column <= lastColumn.charCodeAt(0) - 65; column++) {
          if (++visited > maxRows * maxColumns) return validation;
          validation[cellAddress(row, column)] = options;
        }
      }
    }
  }
  return validation;
}

export function exportWorkbook(sheets, zip, date1904 = false, namesInput, onPivotFallback, protection) {
  const files = {};
  const workbookSheets = [];
  const sheetNames = [];
  const rels = [];
  const overrides = [];
  const names = new Set();
  const printNames = [];
  const styleBook = createStyleBook();
  const tableNames = new Set((namesInput ?? []).map(({ name }) => String(name).toUpperCase()));
  let nextTablePart = 1;
  for (const [index, sheet] of sheets.entries()) {
    const id = index + 1;
    const target = `worksheets/sheet${id}.xml`;
    const base = (sheet.name || `Sheet ${id}`).replace(/[\\/:?*\[\]]/g, " ").replace(/^'+|'+$/g, "").trim() || `Sheet ${id}`;
    let name = base.slice(0, 31);
    for (let suffix = 2; names.has(name.toLowerCase()); suffix++) {
      name = base.slice(0, 30 - String(suffix).length) + " " + suffix;
    }
    names.add(name.toLowerCase());
    sheetNames.push(name);
    workbookSheets.push(`<sheet name="${xml(name)}" sheetId="${id}"${sheet.hidden ? ' state="hidden"' : ""} r:id="rId${id}"/>`);
    if (sheet.print) {
      const settings = normalizePrintSettings(sheet.print);
      const prefix = "'" + name.replaceAll("'", "''") + "'!";
      const addName = (key, reference) => printNames.push(`<definedName name="_xlnm.${key}" localSheetId="${index}">${xml(prefix + reference)}</definedName>`);
      if (settings.range) {
        const [start, end = start] = settings.range.split(":");
        const absolute = (address) => "$" + address[0] + "$" + address.slice(1);
        addName("Print_Area", absolute(start) + ":" + absolute(end));
      }
      if (settings.repeat) {
        const row = settings.range.split(":")[0].slice(1) || "1";
        addName("Print_Titles", `$${row}:$${row}`);
      }
    }
    rels.push(`<Relationship Id="rId${id}" Type="${officeNs}/worksheet" Target="${target}"/>`);
    overrides.push(`<Override PartName="/xl/${target}" ContentType="${worksheetType}"/>`);
    const valueAt = calculateWorkbook(sheets, index, date1904, namesInput);
    const links = Object.entries(sheet.links ?? {}).map(([address, url]) => [address, normalizeCellLink(url)])
      .filter(([address, url]) => /^[A-Z][1-9]\d{0,3}$/.test(address) && Number(address.slice(1)) <= maxRows && url);
    const tableInputs = sheet.tables ?? (sheet.table ? [sheet.table] : []);
    const nativeTables = normalizeSheetTables(tableInputs).map((table) => ({ ...table, part: nextTablePart++ }));
    if (nativeTables.length !== tableInputs.length) throw new Error(`Check the table names and ranges on ${name} before exporting.`);
    files["xl/" + target] = makeWorksheet(sheet, valueAt, styleBook, links, nativeTables);
    if (sheet.chart) writeWorksheetChart(files, overrides, id, name, sheet.chart, valueAt, xml);
    const entries = links.flatMap(([, url], index) => url.startsWith("#") ? [] :
      [`<Relationship Id="rIdLink${index + 1}" Type="${officeNs}/hyperlink" Target="${xml(url)}" TargetMode="External"/>`]);
    for (const table of nativeTables) {
      const tableHeaders = sheetTableHeaders(table, sheet.cells);
      if (!tableHeaders || tableNames.has(table.name.toUpperCase())) throw new Error(`Check the table name and text headers on ${name} before exporting.`);
      tableNames.add(table.name.toUpperCase());
      const tablePath = `tables/table${table.part}.xml`;
      const headers = tableHeaders.map((header, column) => `<tableColumn id="${column + 1}" name="${xml(header)}"/>`).join("");
      const settings = sheet.filter?.range === table.range ? sheet.filter : null;
      const criteria = settings ? `<filterColumn colId="${settings.column.charCodeAt(0) - table.range.charCodeAt(0)}"><filters><filter val="${xml(settings.value)}"/></filters></filterColumn>` : "";
      files["xl/" + tablePath] = `<table xmlns="${mainNs}" id="${table.part}" name="${xml(table.name)}" displayName="${xml(table.name)}" ref="${table.range}" totalsRowShown="0"><autoFilter ref="${table.range}">${criteria}</autoFilter><tableColumns count="${tableHeaders.length}">${headers}</tableColumns><tableStyleInfo name="TableStyleMedium2" showRowStripes="1"/></table>`;
      overrides.push(`<Override PartName="/xl/${tablePath}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>`);
      entries.push(`<Relationship Id="rIdTable${table.part}" Type="${officeNs}/table" Target="../${tablePath}"/>`);
    }
    if (entries.length) {
      const relPath = `xl/worksheets/_rels/sheet${id}.xml.rels`;
      const existing = files[relPath] || `<Relationships xmlns="${packageNs}"></Relationships>`;
      files[relPath] = existing.replace("</Relationships>", () => entries.join("") + "</Relationships>");
    }
    writeWorksheetNotes(files, overrides, id, sheet.notes, xml);
  }
  const pivotCaches = [];
  for (const [index, sheet] of sheets.entries()) {
    if (!sheet.pivot) continue;
    const source = sheet.pivot.source;
    const record = writeWorksheetPivot({
      files, overrides, rels, id: index + 1, sourceName: sheetNames[source], source: sheets[source], sheet, xml,
      valueAt: calculateWorkbook(sheets, source, date1904, namesInput),
    });
    if (record) pivotCaches.push(record);
    else onPivotFallback?.(sheetNames[index]);
  }
  const hasConditions = sheets.some((sheet) => normalizeConditionalRule(sheet.conditionalRule));
  if (hasConditions || styleBook.hasCellStyles()) {
    rels.push(`<Relationship Id="rIdStyles" Type="${officeNs}/styles" Target="styles.xml"/>`);
    overrides.push('<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>');
    files["xl/styles.xml"] = styleBook.markup(hasConditions);
  }
  const workbookViews = sheets.some((sheet) => sheet.freezeFirstRow || sheet.freezeFirstColumn || sheet.frozenRows || sheet.frozenColumns || sheet.hidden || sheet.hideHeadings || sheet.hideGridlines || (sheet.zoomPercent && sheet.zoomPercent !== 100))
    ? `<bookViews><workbookView activeTab="${Math.max(0, sheets.findIndex((sheet) => !sheet.hidden))}"/></bookViews>`
    : "";
  const namedRanges = normalizeNamedRanges(namesInput).map(({ name, sheet, range }) => {
    const absolute = range.replace(/([A-Z])(\d+)/g, (_, column, row) => "$" + column + "$" + row);
    const reference = "'" + sheet.replaceAll("'", "''") + "'!" + absolute;
    return `<definedName name="${xml(name)}">${xml(reference)}</definedName>`;
  });
  const definitions = [...printNames, ...namedRanges];
  const definedNames = definitions.length ? `<definedNames>${definitions.join("")}</definedNames>` : "";
  const workbookProtection = normalizeWorkbookProtection(protection);
  const protectionMarkup = workbookProtection ? `<workbookProtection${protectionAttributes(workbookProtection)}/>` : "";
  const workbookProperties = date1904 ? '<workbookPr date1904="1"/>' : "";
  const pivotCacheList = pivotCaches.length ? `<pivotCaches>${pivotCaches.join("")}</pivotCaches>` : "";
  const calculation = '<calcPr calcId="0" calcMode="auto" fullCalcOnLoad="1"/>';
  files["xl/workbook.xml"] = `<workbook xmlns="${mainNs}" xmlns:r="${officeNs}">${workbookProperties}${protectionMarkup}${workbookViews}<sheets>${workbookSheets.join("")}</sheets>${definedNames}${calculation}${pivotCacheList}</workbook>`;
  files["xl/_rels/workbook.xml.rels"] = `<Relationships xmlns="${packageNs}">${rels.join("")}</Relationships>`;
  files["_rels/.rels"] = `<Relationships xmlns="${packageNs}"><Relationship Id="rId1" Type="${officeNs}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  files["[Content_Types].xml"] = `<Types xmlns="${contentNs}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${workbookType}"/>${overrides.join("")}</Types>`;
  return zip.zipSync(Object.fromEntries(Object.entries(files).map(([name, value]) => [name, zip.strToU8(xmlHead + value)])));
}

export function importWorkbook(bytes, zip, Parser = DOMParser) {
  let total = 0;
  const files = zip.unzipSync(bytes, {
    filter({ name, originalSize }) {
      if (!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|comments[\w.-]*\.xml|(?:worksheets|drawings|charts|tables|pivotTables|pivotCache|comments)\/[\w.-]+\.xml|(?:worksheets|drawings)\/_rels\/[\w.-]+\.xml\.rels)$/.test(name)) return false;
      total += originalSize;
      if (total > 12 * 1024 * 1024) throw new Error("Workbook content is too large.");
      return true;
    },
  });
  const parse = (name) => {
    if (!Object.hasOwn(files, name)) throw new Error("A workbook part is missing.");
    const source = zip.strFromU8(files[name]);
    if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error("The workbook contains unsupported XML.");
    const parsed = new Parser().parseFromString(source, "application/xml");
    if (parsed.getElementsByTagName("parsererror").length) throw new Error("A workbook part is invalid.");
    return parsed;
  };
  const relationships = new Map([...parse("xl/_rels/workbook.xml.rels").getElementsByTagNameNS("*", "Relationship")]
    .filter((part) => part.getAttribute("Type")?.endsWith("/worksheet") && part.getAttribute("TargetMode") !== "External")
    .map((part) => [part.getAttribute("Id"), part.getAttribute("Target")]));
  const textRuns = (node) => [...node.getElementsByTagNameNS("*", "t")].map((run) => run.textContent).join("");
  const shared = Object.hasOwn(files, "xl/sharedStrings.xml")
    ? [...parse("xl/sharedStrings.xml").getElementsByTagNameNS("*", "si")].map(textRuns) : [];
  const styles = Object.hasOwn(files, "xl/styles.xml") ? parse("xl/styles.xml") : null;
  const cellXfs = styles?.getElementsByTagNameNS("*", "cellXfs")[0];
  const savedFormats = Array.from(cellXfs?.children ?? [], (xf) =>
    styleNames.find((format) => String(numberFormats[format]) === xf.getAttribute("numFmtId")));
  const parts = (tag) => styles?.getElementsByTagNameNS(mainNs, tag)[0]?.children ?? [];
  const child = (element, tag) => element?.getElementsByTagNameNS(mainNs, tag)[0];
  const unlockedStyles = Array.from(cellXfs?.children ?? [], (format) => {
    const base = parts("cellStyleXfs")[Number(format.getAttribute("xfId"))];
    const direct = child(format, "protection");
    const protection = ["0", "false"].includes(format.getAttribute("applyProtection"))
      ? child(base, "protection") : direct ?? child(base, "protection");
    return ["0", "false"].includes(protection?.getAttribute("locked"));
  });
  const readColor = (element) => /^(?:[\da-f]{2})?([\da-f]{6})$/i.exec(element?.getAttribute("rgb") ?? "")?.[1];
  const activeStyle = (element) => element && !["0", "false", "none"].includes(element.getAttribute("val"));
  const savedStyles = Array.from(cellXfs?.children ?? [], (format) => {
    const font = parts("fonts")[Number(format.getAttribute("fontId"))];
    const border = parts("borders")[Number(format.getAttribute("borderId"))];
    const fill = child(parts("fills")[Number(format.getAttribute("fillId"))], "patternFill");
    const fontName = child(font, "name")?.getAttribute("val");
    const size = Number(child(font, "sz")?.getAttribute("val"));
    return normalizeCellStyle({
      font: fontName === "Calibri" ? undefined : fontName,
      size: size === 11 ? undefined : size,
      bold: Boolean(activeStyle(child(font, "b"))),
      italic: Boolean(activeStyle(child(font, "i"))),
      underline: Boolean(activeStyle(child(font, "u"))),
      color: readColor(child(font, "color")),
      fill: fill?.getAttribute("patternType") === "solid" ? readColor(child(fill, "fgColor")) : undefined,
      border: ["left", "right", "top", "bottom"].every((side) => child(border, side)?.getAttribute("style") === "thin"),
      align: child(format, "alignment")?.getAttribute("horizontal"),
    });
  });
  const fills = Array.from(styles?.getElementsByTagNameNS(mainNs, "dxfs")[0]?.children ?? [], (dxf) => {
    const color = dxf.getElementsByTagNameNS(mainNs, "fgColor")[0]?.getAttribute("rgb")?.toUpperCase();
    return conditionNames.find((name) => "FF" + conditionalColors[name] === color);
  });
  const workbook = parse("xl/workbook.xml");
  const protection = readProtection(workbook.getElementsByTagNameNS(mainNs, "workbookProtection")[0],
    workbookProtectionCredentials, normalizeWorkbookProtection);
  const date1904 = ["1", "true"].includes(workbook.getElementsByTagNameNS(mainNs, "workbookPr")[0]?.getAttribute("date1904"));
  const definitions = [...workbook.getElementsByTagNameNS("*", "sheet")];
  const printNames = [...workbook.getElementsByTagNameNS(mainNs, "definedName")].filter((item) =>
    ["_xlnm.Print_Area", "_xlnm.Print_Titles"].includes(item.getAttribute("name")) && /^\d+$/.test(item.getAttribute("localSheetId") ?? ""));
  if (!definitions.length || definitions.length > 12) throw new Error("A workbook must contain between 1 and 12 sheets.");
  const worksheetPaths = [];
  const sheets = definitions.map((definition, index) => {
    const relationship = [...definition.attributes].find((attribute) => attribute.localName === "id" && attribute.namespaceURI);
    const target = relationships.get(relationship?.value) || "";
    const path = target.startsWith("/") ? target.slice(1) : "xl/" + target;
    if (!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path)) throw new Error("The workbook uses an unsupported worksheet location.");
    worksheetPaths.push(path);
    const cells = {};
    const formats = {};
    const cellStyles = {};
    const unlockedCells = {};
    let rows = 20;
    let columns = 8;
    const worksheet = parse(path);
    const links = {};
    const linkNodes = worksheet.getElementsByTagNameNS(mainNs, "hyperlink");
    const relPath = path.replace(/\/([^/]+)$/, "/_rels/$1.rels");
    const relationshipNodes = files[relPath] ? [...parse(relPath).getElementsByTagNameNS(packageNs, "Relationship")] : [];
    const notes = readWorksheetNotes(files, parse, relationshipNodes);
    for (const address of Object.keys(notes)) {
      rows = Math.max(rows, Number(address.slice(1)));
      columns = Math.max(columns, address.charCodeAt(0) - 64);
    }
    if (linkNodes.length) {
      const targets = new Map(relationshipNodes
        .filter((node) => node.getAttribute("Type") === officeNs + "/hyperlink" && node.getAttribute("TargetMode") === "External" &&
          !node.getAttribute("Target")?.trim().startsWith("#"))
        .map((node) => [node.getAttribute("Id"), normalizeCellLink(node.getAttribute("Target"))]));
      for (const node of linkNodes) {
        const address = node.getAttribute("ref");
        const id = node.getAttributeNS(officeNs, "id");
        const url = id ? targets.get(id) : normalizeCellLink("#" + node.getAttribute("location"));
        if (!url || !/^[A-Z][1-9]\d{0,3}$/.test(address) || Number(address.slice(1)) > maxRows) continue;
        links[address] = url;
        rows = Math.max(rows, Number(address.slice(1)));
        columns = Math.max(columns, address.charCodeAt(0) - 64);
      }
    }
    const namedPrint = (key) => printNames.find((item) =>
      item.getAttribute("name") === "_xlnm." + key && Number(item.getAttribute("localSheetId")) === index)?.textContent.split("!").at(-1).replaceAll("$", "");
    const setup = worksheet.getElementsByTagNameNS(mainNs, "pageSetup")[0];
    const setupProperties = worksheet.getElementsByTagNameNS(mainNs, "pageSetUpPr")[0];
    const fitToPage = ["1", "true"].includes(setupProperties?.getAttribute("fitToPage"));
    const options = worksheet.getElementsByTagNameNS(mainNs, "printOptions")[0];
    const margins = worksheet.getElementsByTagNameNS(mainNs, "pageMargins")[0];
    const printedRange = namedPrint("Print_Area");
    const titles = namedPrint("Print_Titles");
    const printedFirstRow = printedRange?.match(/^[A-Z]([1-9]\d*)/)?.[1] ?? "1";
    const print = setup || options || margins || printedRange || titles ? normalizePrintSettings({
      range: printedRange, paper: setup?.getAttribute("paperSize") === "1" ? "letter" : "a4",
      orientation: setup?.getAttribute("orientation"), grid: ["1", "true"].includes(options?.getAttribute("gridLines")),
      repeat: titles === printedFirstRow + ":" + printedFirstRow,
      scale: fitToPage ? "fit" : Number(setup?.getAttribute("scale")),
      margins: Object.fromEntries(["top", "right", "bottom", "left"]
        .map((side) => [side, Math.round(Number(margins?.getAttribute(side)) * 25.4)])),
    }) : undefined;
    const name = definition.getAttribute("name") || "";
    const chart = readWorksheetChart(files, parse, worksheet, path, name);
    const validation = readValidation(worksheet);
    let filter = readFilter(worksheet);
    const conditionalRange = worksheet.getElementsByTagNameNS(mainNs, "conditionalFormatting")[0];
    const condition = conditionalRange?.getElementsByTagNameNS(mainNs, "cfRule")[0];
    const threshold = condition?.getElementsByTagNameNS(mainNs, "formula")[0]?.textContent?.trim();
    const conditionalRule = condition?.getAttribute("type") === "cellIs" && threshold
      ? normalizeConditionalRule({
        range: conditionalRange.getAttribute("sqref"),
        operator: condition.getAttribute("operator"),
        threshold: Number(threshold),
        color: fills[condition.getAttribute("dxfId")],
      }) : null;
    const pane = worksheet.getElementsByTagNameNS(mainNs, "pane")[0];
    const frozen = ["frozen", "frozenSplit"].includes(pane?.getAttribute("state"));
    const freezeFirstRow = frozen && pane.getAttribute("ySplit") === "1";
    const freezeFirstColumn = frozen && pane.getAttribute("xSplit") === "1";
    const frozenRows = frozen ? normalizeFreezeCount(Number(pane.getAttribute("ySplit")), maxRows) : undefined;
    const frozenColumns = frozen ? normalizeFreezeCount(Number(pane.getAttribute("xSplit")), maxColumns) : undefined;
    const view = worksheet.getElementsByTagNameNS(mainNs, "sheetView")[0];
    const hideHeadings = ["0", "false"].includes(view?.getAttribute("showRowColHeaders"));
    const hideGridlines = ["0", "false"].includes(view?.getAttribute("showGridLines"));
    const zoom = Number(view?.getAttribute("zoomScale"));
    const zoomPercent = Number.isInteger(zoom) && zoom >= 50 && zoom <= 200 ? zoom : 100;
    const worksheetCells = worksheet.getElementsByTagNameNS(mainNs, "c");
    const sharedFormulas = new Map();
    for (const node of worksheetCells) {
      const formula = node.getElementsByTagNameNS(mainNs, "f")[0];
      const address = node.getAttribute("r");
      if (formula?.getAttribute("t") === "shared" && formula.textContent && /^[A-Z][1-9]\d{0,3}$/.test(address)) {
        sharedFormulas.set(formula.getAttribute("si"), { address, formula: "=" + formula.textContent });
      }
    }
    for (const node of worksheetCells) {
      const address = node.getAttribute("r");
      const formulaNode = node.getElementsByTagNameNS(mainNs, "f")[0];
      let formula = formulaNode?.textContent;
      if (!formula && formulaNode?.getAttribute("t") === "shared") {
        const anchor = sharedFormulas.get(formulaNode.getAttribute("si"));
        if (!anchor || !/^[A-Z][1-9]\d{0,3}$/.test(address)) throw new Error("A shared formula is missing its source cell.");
        formula = shiftCellFormula(anchor.formula, Number(address.slice(1)) - Number(anchor.address.slice(1)),
          address.charCodeAt(0) - anchor.address.charCodeAt(0)).slice(1);
      }
      const value = node.getElementsByTagNameNS("*", "v")[0]?.textContent;
      let raw = value ?? "";
      const type = node.getAttribute("t");
      if (formula) raw = "=" + formula;
      else if (type === "s") {
        if (!/^\d+$/.test(raw) || shared[Number(raw)] === undefined) throw new Error("A shared text value is missing.");
        raw = shared[Number(raw)];
      } else if (type === "inlineStr") raw = textRuns(node);
      else if (type === "b") raw = value === "1" ? "TRUE" : "FALSE";
      else if ((!type || type === "n") && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) &&
          Number.isFinite(Number(raw))) raw = String(Number(raw));
      const format = savedFormats[Number(node.getAttribute("s"))];
      const style = savedStyles[Number(node.getAttribute("s"))];
      const hasStyle = style && Object.keys(style).length;
      const unlocked = unlockedStyles[Number(node.getAttribute("s"))];
      if (!raw && (!format || format === "general") && !hasStyle && !unlocked) continue;
      const literalNumber = ["s", "inlineStr", "str"].includes(type) && raw.trim() &&
        Number.isFinite(Number(raw)) && String(Number(raw)) === raw;
      const literalLogical = ["s", "inlineStr", "str"].includes(type) && /^(TRUE|FALSE)$/i.test(raw);
      if (!formula && (/^[=']/.test(raw) || literalNumber || literalLogical)) raw = "'" + raw;
      if (!/^[A-Z](?:[1-9]\d{0,3})$/.test(address) || raw.length > maxCellLength) {
        throw new Error("Workbook cells exceed the 9,999-row, 26-column, or cell-length limit.");
      }
      if (raw) cells[address] = raw;
      if (format && format !== "general") formats[address] = format;
      if (hasStyle) cellStyles[address] = style;
      if (unlocked) unlockedCells[address] = true;
      rows = Math.max(rows, Number(address.slice(1)));
      columns = Math.max(columns, address.charCodeAt(0) - 64);
    }
    for (const address of Object.keys(validation)) {
      rows = Math.max(rows, Number(address.slice(1)));
      columns = Math.max(columns, address.charCodeAt(0) - 64);
    }
    for (const rule of [filter, conditionalRule, print?.range && print].filter(Boolean)) {
      const end = rule.range.split(":").at(-1);
      rows = Math.max(rows, Number(end.slice(1)));
      columns = Math.max(columns, end.charCodeAt(0) - 64);
    }
    if (chart) {
      rows = Math.max(rows, chart.last);
      columns = Math.max(columns, chart.values.charCodeAt(0) - 64);
    }
    const tables = [];
    for (const part of worksheet.getElementsByTagNameNS(mainNs, "tablePart")) {
      if (tables.length >= 32) break;
      const rel = relationshipNodes.find((entry) => entry.getAttribute("Id") === part.getAttributeNS(officeNs, "id") &&
        entry.getAttribute("Type")?.endsWith("/table") && entry.getAttribute("TargetMode") !== "External");
      const target = rel?.getAttribute("Target") || "";
      const tablePath = target.startsWith("/") ? target.slice(1) : target.replace(/^\.\.\//, "xl/");
      if (!/^xl\/tables\/[\w.-]+\.xml$/.test(tablePath) || !files[tablePath]) continue;
      try {
        const tableXml = parse(tablePath);
        const root = tableXml.documentElement;
        if (root.namespaceURI !== mainNs || root.localName !== "table" || root.getAttribute("headerRowCount") === "0" ||
            Number(root.getAttribute("totalsRowCount"))) continue;
        const candidate = normalizeSheetTable({ name: root.getAttribute("displayName") || root.getAttribute("name"), range: root.getAttribute("ref") });
        if (!candidate || !sheetTableHeaders(candidate, cells)) continue;
        if (tables.some((entry) => sheetTablesOverlap(entry, candidate) || entry.name.toUpperCase() === candidate.name.toUpperCase())) continue;
        tables.push(candidate);
        rows = Math.max(rows, candidate.lastRow);
        columns = Math.max(columns, candidate.lastColumn + 1);
        filter ??= readFilter(tableXml);
      } catch { /* Retain the worksheet data when an optional table part cannot be imported. */ }
    }
    const rowNodes = [...worksheet.getElementsByTagNameNS(mainNs, "row")];
    const rowHeights = normalizeSheetSizes(Object.fromEntries(rowNodes.filter((row) => row.hasAttribute("ht"))
      .map((row) => [row.getAttribute("r"), Number(row.getAttribute("ht")) / 0.75])), maxRows, sheetSizeLimits.row);
    const hiddenRows = normalizeHiddenIndices(rowNodes
      .filter((row) => ["1", "true"].includes(row.getAttribute("hidden")))
      .map((row) => Number(row.getAttribute("r"))));
    rows = Math.max(rows, hiddenRows.at(-1) ?? 0, ...Object.keys(rowHeights).map(Number));
    const columnWidthsRaw = {};
    const hiddenColumns = normalizeHiddenIndices([...worksheet.getElementsByTagNameNS(mainNs, "col")].flatMap((col) => {
      const first = Number(col.getAttribute("min"));
      const last = Math.min(maxColumns, Number(col.getAttribute("max")));
      if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || first > last) return [];
      const indices = Array.from({ length: last - first + 1 }, (_, index) => first + index);
      if (col.hasAttribute("width")) {
        for (const index of indices) columnWidthsRaw[index] = Math.round(Number(col.getAttribute("width")) * 7 + 5);
      }
      return ["1", "true"].includes(col.getAttribute("hidden")) ? indices : [];
    }), maxColumns);
    const columnWidths = normalizeSheetSizes(columnWidthsRaw, maxColumns, sheetSizeLimits.column);
    columns = Math.max(columns, hiddenColumns.at(-1) ?? 0, ...Object.keys(columnWidths).map(Number));
    const hidden = ["hidden", "veryHidden"].includes(definition.getAttribute("state"));
    const protectionNode = worksheet.getElementsByTagNameNS(mainNs, "sheetProtection")[0];
    const protection = ["1", "true"].includes(protectionNode?.getAttribute("sheet"))
      ? readProtection(protectionNode, protectionCredentials, normalizeSheetProtection)
      : null;
    return { name, rows: Math.min(rows, maxRows), columns: Math.min(columns, maxColumns), cells, formats, styles: cellStyles,
      unlockedCells, freezeFirstRow, freezeFirstColumn, frozenRows, frozenColumns, zoomPercent, hideHeadings, hideGridlines, hiddenRows, hiddenColumns, rowHeights, columnWidths, validation, filter, chart, tables, hidden, conditionalRule, print, protection, links, notes };
  });
  const sheetNames = new Map(sheets.map(({ name }, index) => [(name || `Sheet ${index + 1}`).toUpperCase(), name || `Sheet ${index + 1}`]));
  const namedRanges = normalizeNamedRanges([...workbook.getElementsByTagNameNS(mainNs, "definedName")].flatMap((item) => {
    if (item.hasAttribute("localSheetId") || ["1", "true"].includes(item.getAttribute("hidden"))) return [];
    const match = /^(?:'((?:[^']|'')+)'|([\w.]+))!(\$[A-Z]\$(?:[1-9]\d{0,3})(?::\$[A-Z]\$(?:[1-9]\d{0,3}))?)$/i.exec(item.textContent.trim());
    if (!match) return [];
    const sheet = sheetNames.get((match[1]?.replaceAll("''", "'") ?? match[2]).toUpperCase());
    return [{ name: item.getAttribute("name"), sheet, range: match[3] }];
  }));
  for (const [index, sheet] of sheets.entries()) {
    try {
      const pivot = readWorksheetPivot(files, parse, worksheetPaths[index], sheets, index, workbook, namedRanges);
      if (pivot) sheet.pivot = pivot;
    } catch { /* Keep the worksheet cells when the optional PivotTable cannot be read. */ }
    if (!sheet.filter || !sheet.hiddenRows.length) continue;
    const filteredRows = hiddenFilterRows(sheet.filter, calculateWorkbook(sheets, index, date1904, namedRanges));
    sheet.hiddenRows = sheet.hiddenRows.filter((row) => !filteredRows.has(row));
  }
  return { sheets, date1904, namedRanges, protection };
}
