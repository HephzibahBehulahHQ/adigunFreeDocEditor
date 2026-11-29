import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { maxRows, buildPivot, calculateSheet, calculateWorkbook, cellAddress, displayCell, parseChartRange, parseCsv, removeDuplicateRecords, renameSheetReferences, shiftCellFormula, sortSheetRange, splitColumnText, toCsv } from "../sheet-model.js";
import { exportWorkbook, importWorkbook } from "../sheet-xlsx.js";

assert.equal(cellAddress(99, 25), "Z100");
assert.equal(cellAddress(maxRows - 1, 25), "Z9999");
assert.equal(calculateSheet({ A9998: "7", A9999: "=SUM(A9998:A9998)" })("A9999"), 7);
const conditionalTotals = calculateSheet({
  A1: "Open", A2: "OPEN", A3: "Closed", B1: "10", B2: "20", B3: "50",
  C1: '=COUNTIF(A1:A3,"o*")', C2: '=SUMIF(A1:A3,"open",B1)',
  C3: '=AVERAGEIF(B1:B3,">=20")', C4: '=AVERAGEIF(A1:A3,"missing",B1:B3)',
});
assert.deepEqual(["C1", "C2", "C3", "C4"].map(conditionalTotals), [2, 30, 35, "#DIV/0!"]);
assert.equal(shiftCellFormula("=SUM(A1:B2)+$A1+A$1+'Q1 data'!$B$2", 2, 1), "=SUM(B3:C4)+$A3+B$1+'Q1 data'!$B$2");
assert.equal(shiftCellFormula("=Z1", 0, 1), "=#REF!");
assert.equal(renameSheetReferences("=Input!A1+'Input old'!A2", new Map([["INPUT", "Input old"], ["INPUT OLD", "Owner's data"]])), "='Input old'!A1+'Owner''s data'!A2");
assert.equal(calculateSheet({ A1: "=SUM(#REF!:B2)" })("A1"), "#REF!");
const unsorted = { rows: 6, columns: 3, cells: { A1: "Rank", B1: "Name", A2: "10", B2: "North", C2: "=A2*2", A3: "2", B3: "West", C3: "=A3*2", B4: "Blank rank" }, unlockedCells: { B2: true } };
const sorted = sortSheetRange(unsorted, { range: "A1:C4", column: "A", direction: "asc" }, calculateSheet(unsorted.cells));
assert.deepEqual(sorted.cells, { A1: "Rank", B1: "Name", A2: "2", B2: "West", C2: "=A2*2", A3: "10", B3: "North", C3: "=A3*2", B4: "Blank rank" });
assert.deepEqual(sorted.unlockedCells, { B3: true });
assert.deepEqual(sortSheetRange({ ...unsorted, links: { B2: "https://example.com/" } },
  { range: "A1:C4", column: "A", direction: "asc" }, calculateSheet(unsorted.cells)).links, { B3: "https://example.com/" });
const duplicated = { rows: 6, columns: 3, cells: { A1: "Name", B1: "Region", A2: "River", B2: "North", A3: "river", B3: "NORTH", A4: "Canal", B4: "South", C3: "Keep" } };
const cleaned = removeDuplicateRecords(duplicated, "A1:B4", calculateSheet(duplicated.cells));
assert.equal(cleaned.duplicates, 1);
const differentPayload = { ...duplicated, cells: { ...duplicated.cells, B3: "West" } };
assert.equal(removeDuplicateRecords(differentPayload, "A1:B4", calculateSheet(differentPayload.cells)).duplicates, 0);
assert.deepEqual(removeDuplicateRecords(differentPayload, "A1:B4", calculateSheet(differentPayload.cells), "a").records, cleaned.records);
assert.throws(() => removeDuplicateRecords(duplicated, "A1:B4", calculateSheet(duplicated.cells), "C"), /within the record range/);
const blankKeys = { rows: 5, columns: 2, cells: { A1: "ID", B1: "Name", B2: "West", B3: "East",
  A4: "1", B4: "North", A5: "1", B5: "South" } };
assert.equal(removeDuplicateRecords(blankKeys, "A1:B5", calculateSheet(blankKeys.cells), "A").duplicates, 2);
const keptBlankKeys = removeDuplicateRecords(blankKeys, "A1:B5", calculateSheet(blankKeys.cells), "A", { keepBlankKeys: true });
assert.equal(keptBlankKeys.duplicates, 1);
assert.deepEqual(keptBlankKeys.records.cells, { A1: "ID", B1: "Name", B2: "West", B3: "East", A4: "1", B4: "North" });
assert.deepEqual(cleaned.records.cells, { A1: "Name", B1: "Region", A2: "River", B2: "North", A3: "Canal", B3: "South", C3: "Keep" });
assert.deepEqual(splitColumnText({ rows: 4, columns: 3, cells: { A2: '"river;bank";north' } }, "A2:A4", ";"), [["A2", "river;bank"], ["B2", "north"]]);
assert.throws(() => splitColumnText({ rows: 4, columns: 3, cells: { A2: "river;north", B2: "Keep" } }, "A2", ";"), /overwrite B2/);
const pivotSource = { A1: "Region", B1: "Sales", A2: "North", B2: "4", A3: "South", B3: "3", A4: "North", B4: "=B2+2" };
const pivotConfig = { range: "A1:B4", group: "A", measure: "B", aggregate: "sum" };
assert.deepEqual(buildPivot(pivotSource, pivotConfig).cells, { A1: "Region", B1: "SUM of Sales", A2: "North", B2: "10", A3: "South", B3: "3" });
assert.equal(buildPivot(pivotSource, { ...pivotConfig, aggregate: "average" }).cells.B2, "5");
assert.equal(buildPivot(pivotSource, { ...pivotConfig, aggregate: "count" }).cells.B2, "2");
const mixedMeasures = { A1: "Region", B1: "Sales", A2: "North", B2: "0", A3: "North", B3: "Pending", A4: "North" };
assert.equal(buildPivot(mixedMeasures, { ...pivotConfig, aggregate: "count" }).cells.B2, "2");
assert.equal(buildPivot(mixedMeasures, { ...pivotConfig, aggregate: "countNums" }).cells.B2, "1");
for (const [aggregate, expected] of [["min", "-6"], ["max", "-2"]]) {
  const source = { A1: "Region", B1: "Sales", A2: "North", B2: "-6", A3: "North", B3: "-2", A4: "North", B4: "Pending" };
  assert.equal(buildPivot(source, { ...pivotConfig, aggregate }).cells.B2, expected);
}
assert.throws(() => buildPivot(pivotSource, { ...pivotConfig, group: "C" }), /within/);
assert.equal(displayCell(0.375, "percent", "en-US"), "37.50%");
assert.equal(displayCell(1234.5, "decimal", "en-US"), "1234.50");
assert.equal(displayCell(1234.5, "integer", "en-US"), "1,235");
assert.equal(displayCell(1234.5, "scientific", "en-US"), "1.23E3");
assert.equal(displayCell("-1.23e3", "integer", "en-US"), "-1,230");
assert.equal(displayCell("#ERROR!", "number", "en-US"), "#ERROR!");
assert.deepEqual(parseCsv('name,value\r\n"one, two","a ""quote"""\r\n"line\nbreak",5'), [
  ["name", "value"], ["one, two", 'a "quote"'], ["line\nbreak", "5"],
]);
assert.throws(() => parseCsv('"never closed'), /unclosed/);
assert.deepEqual(parseCsv('name\t"one, two"\r\n"line\nbreak"\t"with\ttab"', "\t"), [
  ["name", "one, two"], ["line\nbreak", "with\ttab"],
]);
assert.throws(() => parseCsv("x,".repeat(26) + "x"), /column/);
assert.throws(() => parseCsv("x\n".repeat(maxRows + 1)), /row/);

const cells = { A1: "2", A2: "3", B1: "=A1+A2*4", B2: "=SUM(A1:A2,B1)", C1: "=AVERAGE(A1:A2)", C2: "=MIN(A2,A1)", D1: "=MAX(A1:A2)", D2: "=1/0", E1: "=E2", E2: "=E1", F1: "=unknown(3)" };
const valueAt = calculateSheet(cells);
assert.equal(valueAt("B1"), 14);
assert.equal(valueAt("B2"), 19);
assert.equal(valueAt("C1"), 2.5);
assert.equal(valueAt("C2"), 2);
assert.equal(valueAt("D1"), 3);
assert.equal(valueAt("D2"), "#DIV/0!");
assert.equal(valueAt("E1"), "#CYCLE!");
assert.equal(valueAt("F1"), "#NAME?");
const math = calculateSheet({
  A1: "-1.005", A2: "label", A3: "0x1", B1: "=ROUND(A1,2)",
  B2: "=ABS(A1)", B3: "=MOD(-5,3)", B4: "=COUNT(A1:A3,A2,A4,2E-2)",
  B5: "=ROUND(125,-1)", B6: "=MOD(2,0)", B7: "=ABS(A1:A2)",
  B8: "=ROUNDUP(A1,2)", B9: "=ROUNDDOWN(A1,2)", B10: "=ROUNDUP(125,-1)", B11: "=ROUNDDOWN(125,-1)",
  B12: "=MEDIAN(4,1,2)", B13: "=MEDIAN(A1:A3,5)", B14: "=MEDIAN(A2:A3)",
  B15: "=PRODUCT(A1:A3,2)", B16: "=PRODUCT(A2:A3)", B17: "=PRODUCT(B6,2)",
  B18: "=TRUNC(-12.75)", B19: "=TRUNC(-12.75,1)", B20: "=TRUNC(-127.5,-1)",
  B21: "=INT(-12.75)", B22: "=INT(12.75)", B23: "=INT(1,2)",
});
assert.deepEqual(["B1", "B2", "B3", "B4", "B5", "B6", "B7"].map(math),
  [-1.01, 1.005, 1, 2, 130, "#DIV/0!", "#VALUE!"]);
assert.deepEqual(["B8", "B9", "B10", "B11"].map(math), [-1.01, -1, 130, 120]);
assert.deepEqual(["B12", "B13", "B14"].map(math), [2, 1.9975, "#NUM!"]);
assert.deepEqual(["B15", "B16", "B17"].map(math), [-2.01, 0, "#DIV/0!"]);
assert.deepEqual(["B18", "B19", "B20"].map(math), [-12, -12.7, -120]);
assert.deepEqual(["B21", "B22", "B23"].map(math), [-13, 12, "#VALUE!"]);
const linked = [
  { name: "Totals", cells: { A1: "=SUM('Q1 data'!$A$1:$A$2)", A2: "=missing!A1", A3: "='Q1 data'!B3" } },
  { name: "Q1 data", cells: { A1: "6", A2: "8", B3: "=Totals!A3" } },
];
assert.equal(calculateWorkbook(linked, 0)("A1"), 14);
assert.equal(calculateWorkbook(linked, 0)("A2"), "#REF!");
assert.equal(calculateWorkbook(linked, 0)("A3"), "#CYCLE!");
const text = calculateWorkbook([
  { name: "Report", cells: {
    A1: '=UPPER(TRIM(\'Case Data\'!A1))&" "&LOWER("ID")&" ""001"""',
    A2: "=LEN(A1)", A3: "=LEN(B1)", A4: '=2+3&" units"', A5: '="#REF!"', A6: '=LOWER("no")*2',
  } },
  { name: "Case Data", cells: { A1: "  West   region " } },
], 0);
assert.deepEqual(["A1", "A2", "A3", "A4", "A5", "A6"].map(text),
  ['WEST REGION id "001"', 20, 0, "5 units", "#REF!", "#VALUE!"]);
assert.equal(shiftCellFormula('=A1+1E2&"B2"', 1, 1), '=B2+1E2&"B2"');
const logical = calculateSheet({
  A1: "10", A2: "ready", B1: '=IF(A1>=10,"Ready",1/0)', B2: '=IF(A2="READY",B1,missing!A1)',
  B3: "=NOT(B1<>B2)", B4: "=IF(FALSE,B4,4)", B5: "=IF(FALSE,100)",
  B6: '=IF(1+1&"x"="2x",TRUE(),FALSE())', B7: "=IF(TRUE,2,unsupported())",
  B8: "=IF(FALSE,missing!A1,TRUE)+2", B9: "=IF(FALSE,#REF!,3)",
});
assert.deepEqual(Array.from({ length: 9 }, (_, index) => logical("B" + (index + 1))),
  ["Ready", "Ready", true, 4, false, true, 2, 3, 3]);
assert.equal(displayCell(true, "number"), "TRUE");
assert.equal(toCsv({ A1: "=TRUE", A2: "=FALSE" }), "TRUE\r\nFALSE");
const lookup = calculateWorkbook([
  { name: "Orders", cells: {
    A1: '=VLOOKUP("VALVE",\'Stock List\'!$A$1:$B$4,2,FALSE)',
    A2: '=VLOOKUP("mo?or",\'Stock List\'!A1:B4,2,0)',
    A3: '=VLOOKUP("tag~*",\'Stock List\'!A1:B4,2,FALSE)',
    A4: '=VLOOKUP(13,\'Stock List\'!D1:E4,2)',
    A5: '=VLOOKUP(2,\'Stock List\'!D1:E4,2,TRUE)',
    A6: '=VLOOKUP("valve",\'Stock List\'!A1:B4,3,FALSE)',
    A7: '=VLOOKUP("valve",\'Stock List\'!A1:B4,0,FALSE)',
  } },
  { name: "Stock List", cells: {
    A1: "Valve", B1: "2", A2: "Motor", B2: "Drive", A3: "Tag*", B3: "Literal", A4: "Valve", B4: "4",
    D1: "5", E1: "Five", D2: "10", E2: "First ten", D3: "10", E3: "Second ten", D4: "15", E4: "Fifteen",
  } },
], 0);
assert.deepEqual(Array.from({ length: 7 }, (_, index) => lookup("A" + (index + 1))),
  [2, "Drive", "Literal", "Second ten", "#N/A", "#REF!", "#VALUE!"]);
const dateSheets = [{ name: "Dates", formats: { A1: "date" }, cells: {
  A1: "=DATE(2024,2,29)", A2: "=YEAR(A1)", A3: "=MONTH(A1)", A4: "=DAY(A1)",
  B1: "=DATE(1900,2,29)", B2: "=DAY(60)", B3: "=DATE(2024,3,0)", B4: "=DATE(2023,14,29)",
  C1: "=DATE(10000,1,1)", C2: "=YEAR(-1)", C3: "=DATE(1904,1,1)",
} }];
const dates1900 = calculateWorkbook(dateSheets, 0);
assert.deepEqual(["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3"].map(dates1900),
  [45351, 2024, 2, 29, 60, 29, 45351, 45351, "#NUM!", "#NUM!", 1462]);
const dates1904 = calculateWorkbook(dateSheets, 0, true);
assert.equal(dates1904("A1"), 43889);
assert.equal(dates1904("C3"), 0);
assert.equal(displayCell(dates1904("A1"), "date", undefined, true), "2024-02-29");
assert.equal(displayCell(60, "date"), "1900-02-29");
const namedSheets = [
  { name: "Summary", cells: { A1: "=SUM(a1_orders)", A2: "=order_count+1", A3: '=VLOOKUP("Bolt",Price_List,2,FALSE)', A4: "=A1_orders" } },
  { name: "Jon's orders", cells: { A1: "11", A2: "9", B2: "Bolt", C2: "8", B3: "Washer", C3: "12" } },
];
const namedRanges = [
  { name: "A1_Orders", sheet: "Jon's orders", range: "A1:A2" },
  { name: "Order_Count", sheet: "Jon's orders", range: "A1" },
  { name: "Price_List", sheet: "Jon's orders", range: "B2:C3" },
  { name: "Last_Row", sheet: "Jon's orders", range: "A99:B100" },
];
assert.deepEqual(["A1", "A2", "A3", "A4"].map(calculateWorkbook(namedSheets, 0, false, namedRanges)),
  [20, 12, 8, "#VALUE!"]);
assert.equal(shiftCellFormula("=SUM(A1_Orders)+A1", 1, 1), "=SUM(A1_Orders)+B2");
assert.deepEqual(parseCsv(toCsv({ A1: "2", B1: "=A1*3", A2: 'a,"b"', B2: "@external" })), [["2", "6"], ['a,"b"', "'@external"]]);
assert.deepEqual(parseCsv(toCsv({ A1: "-1.23e3", B1: "+.5", C1: "'=literal" })), [["-1.23e3", "+.5", "'=literal"]]);
console.log("Sheets calculations, CSV quoting, and input limits passed.");

const zipContext = { Uint8Array, Uint16Array, Uint32Array, Int32Array, TextEncoder, TextDecoder };
vm.runInNewContext(fs.readFileSync(new URL("../assets/vendor/fflate.min.js", import.meta.url), "utf8"), zipContext);
const zip = zipContext.fflate;
const dom = new JSDOM();
try {
  const pivotDefinition = { source: 0, range: "A1:B4", group: "A", measure: "B", aggregate: "sum", outputRows: 3 };
  const pivotCells = { A1: "Region", B1: "Units", A2: "North", B2: "4", A3: "South", B3: "7", A4: "North", B4: "2" };
  const tableSettings = { name: "RegionalSales", range: "A1:B4" };
  const tableFilter = { range: "A1:B4", column: "A", value: "North" };
  const costTable = { name: "CostSummary", range: "D1:E3" };
  const tableCells = { ...pivotCells, D1: "Category", E1: "Cost", D2: "Travel", E2: "19" };
  const nativeTable = exportWorkbook([{ name: "Sales", cells: tableCells, tables: [tableSettings, costTable], filter: tableFilter }], zip);
  const tableFiles = zip.unzipSync(nativeTable);
  assert.match(zip.strFromU8(tableFiles["xl/tables/table1.xml"]), /displayName="RegionalSales" ref="A1:B4"/);
  const [reopenedTable] = importWorkbook(nativeTable, zip, dom.window.DOMParser).sheets;
  assert.deepEqual(reopenedTable.tables.map(({ name, range }) => ({ name, range })), [tableSettings, costTable]);
  assert.match(zip.strFromU8(tableFiles["xl/worksheets/sheet1.xml"]), /<tableParts count="2">/);
  assert.equal(reopenedTable.filter.value, "North");
  assert.throws(() => exportWorkbook([{ name: "Sales", cells: tableCells, tables: [tableSettings, { name: "Overlap", range: "A1:C4" }] }], zip), /table names and ranges/);
  const pivotSheets = [
    { name: "Source", cells: pivotCells },
    { name: "Summary", ...buildPivot(pivotCells, pivotDefinition), pivot: pivotDefinition, chart: parseChartRange("A1:B3") },
  ];
  const pivotBytes = exportWorkbook(pivotSheets, zip);
  const pivotParts = zip.unzipSync(pivotBytes);
  assert.match(zip.strFromU8(pivotParts["xl/workbook.xml"]), /<pivotCache cacheId="2" r:id="rIdPivotCache2"/);
  assert.match(zip.strFromU8(pivotParts["xl/pivotCache/pivotCacheRecords2.xml"]), /<r><x v="0"\/><n v="4"\/><\/r>/);
  const pivotWorkbook = importWorkbook(pivotBytes, zip, dom.window.DOMParser);
  assert.deepEqual(pivotWorkbook.sheets[1].pivot, pivotDefinition);
  const namedPivotParts = zip.unzipSync(exportWorkbook(pivotSheets, zip, false, [{ name: "SourceData", sheet: "Source", range: "A1:B4" }]));
  const pivotCachePath = "xl/pivotCache/pivotCacheDefinition2.xml";
  namedPivotParts[pivotCachePath] = zip.strToU8(zip.strFromU8(namedPivotParts[pivotCachePath])
    .replace(/<worksheetSource [^>]+\/>/, '<worksheetSource name="sourcedata"/>'));
  const namedPivot = importWorkbook(zip.zipSync(namedPivotParts), zip, dom.window.DOMParser);
  assert.deepEqual(namedPivot.sheets[1].pivot, pivotDefinition);
  const tablePivotParts = zip.unzipSync(exportWorkbook([{ ...pivotSheets[0], tables: [tableSettings] }, pivotSheets[1]], zip));
  tablePivotParts[pivotCachePath] = zip.strToU8(zip.strFromU8(tablePivotParts[pivotCachePath])
    .replace(/<worksheetSource [^>]+\/>/, '<worksheetSource name="regionalsales" sheet="Source"/>'));
  const tablePivot = importWorkbook(zip.zipSync(tablePivotParts), zip, dom.window.DOMParser);
  assert.deepEqual(tablePivot.sheets[1].pivot, pivotDefinition);
  const nearbyPivot = { ...pivotSheets[1], cells: { ...pivotSheets[1].cells, A4: "Manual label", B4: "42" } };
  const nearbyWorkbook = importWorkbook(exportWorkbook([pivotSheets[0], nearbyPivot], zip), zip, dom.window.DOMParser);
  assert.equal(nearbyWorkbook.sheets[1].pivot.outputRows, 3);
  assert.equal(nearbyWorkbook.sheets[1].cells.A4, "Manual label");
  assert.equal(nearbyWorkbook.sheets[1].cells.B4, "42");
  for (const aggregate of ["min", "max", "countNums"]) {
    const pivot = { ...pivotDefinition, aggregate };
    const summary = buildPivot(pivotCells, pivot);
    const bytes = exportWorkbook([pivotSheets[0], { ...pivotSheets[1], ...summary, pivot }], zip);
    const parts = zip.unzipSync(bytes);
    assert.ok(zip.strFromU8(parts["xl/pivotTables/pivotTable2.xml"]).includes(`subtotal="${aggregate}"`));
    const reopened = importWorkbook(bytes, zip, dom.window.DOMParser).sheets[1];
    assert.deepEqual(reopened.pivot, pivot);
    assert.equal(reopened.cells.B2, summary.cells.B2);
  }
  assert.deepEqual(pivotWorkbook.sheets[1].chart, pivotSheets[1].chart);
  const target = "https://example.com/?a=1&b=2";
  const linkedPivot = { ...pivotSheets[1], links: { A2: target, L24: target, B2: "javascript:alert(1)" } };
  const reopenedPivot = importWorkbook(exportWorkbook([pivotSheets[0], linkedPivot], zip), zip, dom.window.DOMParser).sheets[1];
  assert.deepEqual(reopenedPivot.links, { A2: target, L24: target });
  assert.equal(reopenedPivot.cells.A2, linkedPivot.cells.A2);
  assert.equal(reopenedPivot.rows, 24);
  assert.equal(reopenedPivot.columns, 12);
  assert.deepEqual(reopenedPivot.pivot, pivotDefinition);
  assert.deepEqual(reopenedPivot.chart, linkedPivot.chart);
  const notes = { A2: { text: "Review <North> & South\nConfirm units", author: "Reviewer" },
    L24: { text: "Note on a blank cell", author: "Adigun Sheets" } };
  const noteBytes = exportWorkbook([pivotSheets[0], { ...linkedPivot, notes }], zip);
  const noteSheet = importWorkbook(noteBytes, zip, dom.window.DOMParser).sheets[1];
  assert.deepEqual(noteSheet.notes, notes);
  assert.deepEqual(noteSheet.chart, linkedPivot.chart);
  assert.deepEqual(noteSheet.pivot, pivotDefinition);
  assert.equal(noteSheet.links.A2, target);
  assert.equal(noteSheet.cells.L24, undefined);
  const jump = "#'Owner''s data'!B44";
  const workbookLinks = [{ name: "Home", cells: { A1: "Open data" }, links: { A1: jump } }, { name: "Owner's data", cells: { B44: "Target" } }];
  const workbookLinkBytes = exportWorkbook(workbookLinks, zip);
  const linkedParts = zip.unzipSync(workbookLinkBytes);
  assert.equal(linkedParts["xl/worksheets/_rels/sheet1.xml.rels"], undefined);
  assert.deepEqual(importWorkbook(workbookLinkBytes, zip, dom.window.DOMParser).sheets[0].links, { A1: jump });
  const [home, data] = workbookLinks;
  const definedLinkBytes = exportWorkbook([{ ...home, links: { A1: "#Sales" } }, data], zip, false,
    [{ name: "Sales", sheet: data.name, range: "B44:C45" }]);
  const definedLink = importWorkbook(definedLinkBytes, zip, dom.window.DOMParser);
  assert.deepEqual(definedLink.sheets[0].links, { A1: "#Sales" });
  assert.deepEqual(definedLink.namedRanges, [{ name: "Sales", sheet: data.name, range: "B44:C45" }]);
  assert.match(zip.strFromU8(zip.unzipSync(definedLinkBytes)["xl/worksheets/sheet1.xml"]), /location="Sales"/);
  const omitted = [];
  const stale = exportWorkbook([{ ...pivotSheets[0], cells: { ...pivotCells, B2: "9" } }, pivotSheets[1]], zip, false, [], (name) => omitted.push(name));
  assert.deepEqual(omitted, ["Summary"]);
  assert.equal(importWorkbook(stale, zip, dom.window.DOMParser).sheets[1].cells.B2, "6");
  assert.equal(importWorkbook(stale, zip, dom.window.DOMParser).sheets[1].pivot, undefined);
  const protectedSheets = [
    { name: "Schedule", cells: { A1: "Keep" }, protection: { objects: true, scenarios: true } },
    { name: "Locked", cells: { A1: "=1+2", B1: "Editable" }, unlockedCells: { B1: true, C1: true },
      formats: { B1: "number" }, protection: { password: "ABCD", formatCells: false } },
    { name: "Editable", cells: { A1: "Change" }, hidden: true },
  ];
  const structureProtection = { lockStructure: true, workbookPassword: "ABCD", lockWindows: false };
  const protectedBytes = exportWorkbook(protectedSheets, zip, false, [], undefined, structureProtection);
  const protectedParts = zip.unzipSync(protectedBytes);
  const workbookXml = zip.strFromU8(protectedParts["xl/workbook.xml"]);
  assert.match(workbookXml, /<workbookProtection workbookPassword="ABCD" lockStructure="1" lockWindows="0"\/><bookViews>/);
  const protectedXml = zip.strFromU8(protectedParts["xl/worksheets/sheet2.xml"]);
  assert.match(zip.strFromU8(protectedParts["xl/styles.xml"]), /applyProtection="1"><protection locked="0"\/><\/xf>/);
  assert.match(protectedXml, /<\/sheetData><sheetProtection sheet="1" password="ABCD" formatCells="0"\/>/);
  const protectedWorkbook = importWorkbook(protectedBytes, zip, dom.window.DOMParser);
  assert.deepEqual(protectedWorkbook.protection, structureProtection);
  const reopenedProtection = protectedWorkbook.sheets;
  assert.deepEqual(reopenedProtection.map((sheet) => sheet.protection),
    [protectedSheets[0].protection, protectedSheets[1].protection, null]);
  assert.equal(reopenedProtection[1].cells.A1, "=1+2");
  assert.deepEqual(reopenedProtection[1].unlockedCells, { B1: true, C1: true });
  assert.equal(reopenedProtection[1].formats.B1, "number");
  const namedBytes = exportWorkbook(namedSheets, zip, false, namedRanges);
  const longSheet = { name: "Long", cells: { A9998: "7", A9999: "=A9998+3" } };
  const [reopenedLong] = importWorkbook(exportWorkbook([longSheet], zip), zip, dom.window.DOMParser).sheets;
  assert.equal(reopenedLong.rows, maxRows);
  assert.deepEqual(reopenedLong.cells, longSheet.cells);
  const namedFile = importWorkbook(namedBytes, zip, dom.window.DOMParser);
  assert.deepEqual(namedFile.namedRanges, namedRanges);
  assert.deepEqual(["A1", "A2", "A3"].map(calculateWorkbook(namedFile.sheets, 0, false, namedFile.namedRanges)), [20, 12, 8]);
  const textSheets = [{ name: "Text", cells: { A1: "  Case ", A2: '=UPPER(TRIM(A1))&" & notes"', A3: '="#REF!"', A4: "=missing!A1", A5: "=NOT(FALSE())", A6: "=1/0", A7: "=A7+1" } }];
  const textBytes = exportWorkbook(textSheets, zip);
  const keyedRecords = removeDuplicateRecords(differentPayload, "A1:B4", calculateSheet(differentPayload.cells), "A").records;
  const deduplicatedBytes = exportWorkbook([{ name: "Records", ...keyedRecords }], zip);
  assert.deepEqual(importWorkbook(deduplicatedBytes, zip, dom.window.DOMParser).sheets[0].cells, cleaned.records.cells);
  const roundingCells = {
    A1: "-1.005",
    B1: "=ROUNDUP(A1,2)",
    B2: "=ROUNDDOWN(A1,2)",
    B3: "=MEDIAN(A1,5)",
    B4: "=PRODUCT(A1,2)",
    B5: "=TRUNC(A1,2)",
    B6: "=INT(A1)",
  };
  const roundingBytes = exportWorkbook([{ name: "Rounding", cells: roundingCells }], zip);
  const roundingXml = zip.strFromU8(zip.unzipSync(roundingBytes)["xl/worksheets/sheet1.xml"]);
  assert.match(roundingXml, /<c r="B1"><f>ROUNDUP\(A1,2\)<\/f><v>-1\.01<\/v><\/c>/);
  assert.match(roundingXml, /<c r="B2"><f>ROUNDDOWN\(A1,2\)<\/f><v>-1<\/v><\/c>/);
  const reopenedRounding = importWorkbook(roundingBytes, zip, dom.window.DOMParser).sheets;
  assert.deepEqual(reopenedRounding[0].cells, roundingCells);
  assert.deepEqual(["B1", "B2"].map(calculateWorkbook(reopenedRounding, 0)), [-1.01, -1]);
  assert.equal(calculateWorkbook(reopenedRounding, 0)("B3"), 1.9975);
  assert.equal(calculateWorkbook(reopenedRounding, 0)("B4"), -2.01);
  assert.equal(calculateWorkbook(reopenedRounding, 0)("B5"), -1);
  assert.equal(calculateWorkbook(reopenedRounding, 0)("B6"), -2);
  const segmentCells = {
    A1: "AB-123", B1: "=LEFT(A1)", B2: "=RIGHT(A1,3)", B3: "=MID(A1,2,3)",
    B4: "=RIGHT(A1,0)", B5: "=MID(A1,0,1)", B6: "=LEFT(A1,-1)", B7: "=MID(A1,99,2)",
  };
  const segmentBytes = exportWorkbook([{ name: "Segments", cells: segmentCells }], zip);
  const [segmentSheet] = importWorkbook(segmentBytes, zip, dom.window.DOMParser).sheets;
  assert.deepEqual(segmentSheet.cells, segmentCells);
  assert.deepEqual(["B1", "B2", "B3", "B4", "B5", "B6", "B7"].map(calculateWorkbook([segmentSheet], 0)),
    ["A", "123", "B-1", "", "#VALUE!", "#VALUE!", ""]);
  const textParts = zip.unzipSync(textBytes);
  const textXml = zip.strFromU8(textParts["xl/worksheets/sheet1.xml"]);
  assert.match(zip.strFromU8(textParts["xl/workbook.xml"]), /<calcPr calcId="0" calcMode="auto" fullCalcOnLoad="1"\/>/);
  assert.match(textXml, /<c r="A2" t="str"><f>[^<]+<\/f><v>CASE &amp; notes<\/v><\/c>/);
  assert.match(textXml, /<c r="A3" t="str"><f>[^<]+<\/f><v>#REF!<\/v><\/c>/);
  assert.match(textXml, /<c r="A4" t="e"><f>missing!A1<\/f><v>#REF!<\/v><\/c>/);
  assert.match(textXml, /<c r="A5" t="b"><f>NOT\(FALSE\(\)\)<\/f><v>1<\/v><\/c>/);
  assert.match(textXml, /<c r="A6" t="e"><f>1\/0<\/f><v>#DIV\/0!<\/v><\/c>/);
  assert.match(textXml, /<c r="A7"><f>A7\+1<\/f><\/c>/);
  assert.deepEqual(importWorkbook(textBytes, zip, dom.window.DOMParser).sheets[0].cells, textSheets[0].cells);
  const lookupCells = { A1: "Bolt", B1: "8", C1: '=VLOOKUP("bolt",A1:B1,2,FALSE)', C2: '=VLOOKUP("nut",A1:B1,2,FALSE)' };
  const lookupBytes = exportWorkbook([{ name: "Inventory", cells: lookupCells }], zip);
  const xlookupCells = {
    A1: "10", A2: "30", A3: "10", B1: "First", B2: "Higher", B3: "Last",
    C1: "=XLOOKUP(10,A1:A3,B1:B3)", C2: "=XLOOKUP(10,A1:A3,B1:B3,,, -1)",
    C3: '=XLOOKUP(20,A1:A3,B1:B3,"Missing")', C4: "=XLOOKUP(20,A1:A3,B1:B3,,1)",
    C5: '=XLOOKUP("Hi*",B1:B3,A1:A3,,2)', C6: '=IF(TRUE,"XLOOKUP(",0)',
    D1: "10", D2: "20", D3: "30", E1: "30", E2: "20", E3: "10",
    F1: "=XLOOKUP(20,D1:D3,B1:B3,,,2)", F2: "=XLOOKUP(25,E1:E3,B1:B3,,-1,-2)",
    F3: "=XLOOKUP(25,D1:D3,B1:B3,,1,2)", F4: "=XLOOKUP(40,D1:D3,B1:B3,,,2)",
  };
  const xlookupBytes = exportWorkbook([{ name: "Lookup", cells: xlookupCells }], zip);
  const [xlookupSheet] = importWorkbook(xlookupBytes, zip, dom.window.DOMParser).sheets;
  assert.equal(xlookupSheet.cells.C1, "=_xlfn.XLOOKUP(10,A1:A3,B1:B3)");
  assert.equal(xlookupSheet.cells.C6, xlookupCells.C6);
  assert.deepEqual(["C1", "C2", "C3", "C4", "C5"].map(calculateWorkbook([xlookupSheet], 0)),
    ["First", "Last", "Missing", "Higher", 30]);
  assert.deepEqual(["F1", "F2", "F3", "F4"].map(calculateWorkbook([xlookupSheet], 0)), ["Higher", "Higher", "Last", "#N/A"]);
  const horizontalCells = {
    B2: "West", C2: "East", B3: "26", C3: "37",
    B5: "10", C5: "20", D5: "30", B6: "Early", C6: "Middle", D6: "Late",
    A1: '=HLOOKUP("e*",B2:C3,2,FALSE)', A2: "=HLOOKUP(28,B5:D6,2)",
    A3: '=HLOOKUP("East",B2:C3,3,FALSE)', A4: '=HLOOKUP("North",B2:C3,2,FALSE)',
  };
  const [horizontalSheet] = importWorkbook(exportWorkbook([{ name: "Horizontal", cells: horizontalCells }], zip),
    zip, dom.window.DOMParser).sheets;
  assert.deepEqual(horizontalSheet.cells, horizontalCells);
  assert.deepEqual(["A1", "A2", "A3", "A4"].map(calculateWorkbook([horizontalSheet], 0)), [37, "Middle", "#REF!", "#N/A"]);
  const indexMatchCells = {
    A1: "15", A2: "25", A3: "35", B1: "North", B2: "West", B3: "East",
    C1: '=INDEX(A1:A3,MATCH("w*",B1:B3,0))', C2: "=MATCH(28,A1:A3,1)",
    C3: "=MATCH(28,D1:D3,-1)", C4: '=MATCH("North",A1:B1,0)',
    C5: "=INDEX(A1:B3,2,2)", C6: "=INDEX(A1:B3,4,2)", C7: '=MATCH("Other",B1:B3,0)',
    D1: "50", D2: "30", D3: "10",
  };
  const [indexMatchSheet] = importWorkbook(exportWorkbook([{ name: "Index and match", cells: indexMatchCells }], zip),
    zip, dom.window.DOMParser).sheets;
  assert.deepEqual(indexMatchSheet.cells, indexMatchCells);
  assert.deepEqual(["C1", "C2", "C3", "C4", "C5", "C6", "C7"].map(calculateWorkbook([indexMatchSheet], 0)),
    [25, 2, 2, 2, "West", "#REF!", "#N/A"]);
  const fallbackCells = {
    A1: "=1/0", A2: "=IFERROR(A1,7)", A3: "=IFNA(A1,7)",
    A4: '=IFNA(VLOOKUP("missing",B1:C1,2,FALSE),"Missing")',
    A5: "=IFERROR(12,1/0)", A6: '=IFERROR("#N/A","fallback")',
    A7: "=IFERROR(A7,0)", B1: "stock", C1: "20",
    A8: '=IFERROR(unsupported(SUM(1,2)),"fallback")', A9: "=UnknownName",
    A10: "=IFERROR(#DIV/0!,0)", A11: '=IFNA(NA(),"Missing")',
    A12: "=IFNA(#VALUE!,0)", A13: "=IF(FALSE,#NULL!,12)",
    D1: "=ISERROR(A1)", D2: "=ISNA(NA())", D3: "=ISERR(NA())",
    D4: '=ISNA("#N/A")', D5: "=ISERR(A1)", D6: "=ISERROR(D6)",
    E1: '=""', E2: "=ISBLANK(E1)", E3: "=ISBLANK(F1)",
    E4: "=ISNUMBER(C1)", E5: "=ISTEXT(B1)", E6: "=ISTEXT(A1)", E7: '=ISNUMBER("20")',
  };
  const fallbackBytes = exportWorkbook([{ name: "Fallbacks", cells: fallbackCells }], zip);
  const logicalCells = { A1: "TRUE", A2: "FALSE", A3: "'TRUE", B1: "=IF(A1,1,0)", B2: "=ISLOGICAL(A2)", B3: "=ISTEXT(A3)" };
  const logicalBytes = exportWorkbook([{ name: "Logical cells", cells: logicalCells }], zip);
  assert.match(zip.strFromU8(zip.unzipSync(logicalBytes)["xl/worksheets/sheet1.xml"]), /<c r="A1" t="b"><v>1<\/v><\/c>/);
  const [logicalSheet] = importWorkbook(logicalBytes, zip, dom.window.DOMParser).sheets;
  assert.deepEqual(logicalSheet.cells, logicalCells);
  assert.deepEqual(["B1", "B2", "B3"].map(calculateWorkbook([logicalSheet], 0)), [1, true, true]);
  assert.match(zip.strFromU8(zip.unzipSync(fallbackBytes)["xl/worksheets/sheet1.xml"]),
    /<c r="A9" t="e"><f>UnknownName<\/f><v>#NAME\?<\/v><\/c>/);
  const [fallbackSheet] = importWorkbook(fallbackBytes, zip, dom.window.DOMParser).sheets;
  assert.deepEqual(fallbackSheet.cells, fallbackCells);
  assert.deepEqual(["A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9"].map(calculateWorkbook([fallbackSheet], 0)),
    [7, "#DIV/0!", "Missing", 12, "#N/A", "#CYCLE!", "fallback", "#NAME?"]);
  assert.deepEqual(["A10", "A11", "A12", "A13"].map(calculateWorkbook([fallbackSheet], 0)), [0, "Missing", "#VALUE!", 12]);
  assert.deepEqual(["D1", "D2", "D3", "D4", "D5", "D6"].map(calculateWorkbook([fallbackSheet], 0)),
    [true, true, false, false, true, "#CYCLE!"]);
  assert.deepEqual(["E2", "E3", "E4", "E5", "E6", "E7"].map(calculateWorkbook([fallbackSheet], 0)),
    [false, true, true, true, false, false]);
  const sharedSource = { A1: "2", A2: "5", B1: "=A1*$A$1", B2: "=A2*$A$1" };
  const sharedParts = zip.unzipSync(exportWorkbook([{ name: "Shared", cells: sharedSource }], zip));
  const sharedPath = "xl/worksheets/sheet1.xml";
  const sharedXml = zip.strFromU8(sharedParts[sharedPath]);
  sharedParts[sharedPath] = zip.strToU8(sharedXml
    .replace("<f>A1*$A$1</f>", '<f t="shared" si="0" ref="B1:B2">A1*$A$1</f>')
    .replace("<f>A2*$A$1</f>", '<f t="shared" si="0"/>'));
  const [sharedSheet] = importWorkbook(zip.zipSync(sharedParts), zip, dom.window.DOMParser).sheets;
  assert.deepEqual(sharedSheet.cells, sharedSource);
  sharedSheet.cells.A2 = "7";
  assert.equal(calculateWorkbook([sharedSheet], 0)("B2"), 14);
  const savedShared = exportWorkbook([sharedSheet], zip);
  const savedSharedXml = zip.strFromU8(zip.unzipSync(savedShared)[sharedPath]);
  assert.match(savedSharedXml, /<c r="B2"><f>A2\*\$A\$1<\/f><v>14<\/v><\/c>/);
  const [reopenedShared] = importWorkbook(savedShared, zip, dom.window.DOMParser).sheets;
  assert.deepEqual(reopenedShared.cells, { ...sharedSource, A2: "7" });
  sharedParts[sharedPath] = zip.strToU8(zip.strFromU8(sharedParts[sharedPath])
    .replace('<f t="shared" si="0"/>', '<f t="shared" si="1"/>'));
  assert.throws(() => importWorkbook(zip.zipSync(sharedParts), zip, dom.window.DOMParser), /missing its source cell/);
  const lookupXml = zip.strFromU8(zip.unzipSync(lookupBytes)["xl/worksheets/sheet1.xml"]);
  assert.match(lookupXml, /<c r="C1"><f>[^<]+<\/f><v>8<\/v><\/c>/);
  assert.match(lookupXml, /<c r="C2" t="e"><f>[^<]+<\/f><v>#N\/A<\/v><\/c>/);
  assert.deepEqual(importWorkbook(lookupBytes, zip, dom.window.DOMParser).sheets[0].cells, lookupCells);
  const conditionalFormulas = {
    A1: '=COUNTIF(Orders!A1:A3,"Open")',
    A2: '=SUMIF(Orders!A1:A3,"Open",Orders!B1:B3)',
    A3: '=AVERAGEIF(Orders!A1:A3,"Open",Orders!B1:B3)',
    A4: '=COUNTIFS(Orders!A1:A3,"o*",Orders!B1:B3,">=15")',
    A5: '=SUMIFS(Orders!B1:B3,Orders!A1:A3,"Open",Orders!B1:B3,">=15")',
    A6: '=AVERAGEIFS(Orders!B1:B3,Orders!A1:A3,"Open",Orders!B1:B3,">=15")',
    A7: '=COUNTIFS(Orders!A1:A3,"Open",Orders!B1:B2,">=15")',
  };
  const conditionalBytes = exportWorkbook([
    { name: "Summary", cells: conditionalFormulas },
    { name: "Orders", cells: { A1: "Open", A2: "Closed", A3: "open", B1: "12", B2: "40", B3: "18" } },
  ], zip);
  const conditionalXml = zip.strFromU8(zip.unzipSync(conditionalBytes)["xl/worksheets/sheet1.xml"]);
  const parsedSummary = new dom.window.DOMParser().parseFromString(conditionalXml, "application/xml");
  assert.deepEqual([...parsedSummary.getElementsByTagName("c")].map(cell => cell.getElementsByTagName("v")[0].textContent),
    ["2", "30", "15", "1", "18", "18", "#VALUE!"]);
  const reopenedConditional = importWorkbook(conditionalBytes, zip, dom.window.DOMParser).sheets;
  assert.deepEqual(reopenedConditional[0].cells, conditionalFormulas);
  const extremaCells = { A1: "Open", A2: "Open", A3: "Closed", B1: "-10", B2: "-5", B3: "20",
    C1: '=MINIFS(B1:B3,A1:A3,"Open")', C2: '=MAXIFS(B1:B3,A1:A3,"Open")', C3: '=MAXIFS(B1:B3,A1:A3,"Missing")' };
  const extremaBytes = exportWorkbook([{ name: "Extrema", cells: extremaCells }], zip);
  const [extremaSheet] = importWorkbook(extremaBytes, zip, dom.window.DOMParser).sheets;
  assert.equal(extremaSheet.cells.C1, '=_xlfn.MINIFS(B1:B3,A1:A3,"Open")');
  assert.equal(extremaSheet.cells.C2, '=_xlfn.MAXIFS(B1:B3,A1:A3,"Open")');
  assert.deepEqual(["C1", "C2", "C3"].map(calculateWorkbook([extremaSheet], 0)), [-10, -5, 0]);
  reopenedConditional[1].cells.A2 = "Open";
  assert.deepEqual(["A1", "A2", "A3"].map(calculateWorkbook(reopenedConditional, 0)), [3, 70, 70 / 3]);
  const numericParts = zip.unzipSync(conditionalBytes);
  const ordersPath = "xl/worksheets/sheet2.xml";
  const ordersXml = zip.strFromU8(numericParts[ordersPath]);
  numericParts[ordersPath] = zip.strToU8(ordersXml.replace("<v>12</v>", "<v>1.20E+01</v>")
    .replace("<v>18</v>", "<v>18.000</v>"));
  const importedNumbers = importWorkbook(zip.zipSync(numericParts), zip, dom.window.DOMParser).sheets;
  assert.equal(importedNumbers[1].cells.B1, "12");
  assert.equal(importedNumbers[1].cells.B3, "18");
  assert.deepEqual(["A1", "A2", "A3"].map(calculateWorkbook(importedNumbers, 0)), [2, 30, 15]);
  const literalBytes = exportWorkbook([{ name: "IDs", cells: {
    A1: "'12", A2: "12", B1: '=COUNTIF(A1:A2,12)', B2: '=SUMIF(A1:A2,12)',
  } }], zip);
  const [literalSheet] = importWorkbook(literalBytes, zip, dom.window.DOMParser).sheets;
  assert.equal(literalSheet.cells.A1, "'12");
  assert.equal(literalSheet.cells.A2, "12");
  assert.deepEqual(["B1", "B2"].map(calculateWorkbook([literalSheet], 0)), [1, 12]);
  const dateBytes = exportWorkbook(dateSheets, zip, true);
  const monthCells = { A1: "=EDATE(DATE(2024,1,31),1)", A2: "=EOMONTH(DATE(2024,3,15),-1)", A3: "=EDATE(DATE(2024,3,31),-1.9)",
    B1: '=DAYS("2024-03-01",A1)', B2: "=DAYS(A1,DATE(2024,3,1))", B3: '=DAYS("2024-02-30",A1)',
    C1: "2024-02-29", C2: "=DATEVALUE(C1)", C3: '=DATEVALUE("2024-00-01")' };
  for (const date1904 of [false, true]) {
    const monthBytes = exportWorkbook([{ name: "Dates", cells: monthCells }], zip, date1904);
    const monthWorkbook = importWorkbook(monthBytes, zip, dom.window.DOMParser);
    assert.deepEqual(monthWorkbook.sheets[0].cells, monthCells);
    assert.deepEqual(["A1", "A2", "A3"].map(calculateWorkbook(monthWorkbook.sheets, 0, date1904)),
      Array(3).fill(date1904 ? 43889 : 45351));
    assert.deepEqual(["B1", "B2", "B3"].map(calculateWorkbook(monthWorkbook.sheets, 0, date1904)), [1, -1, "#VALUE!"]);
    assert.deepEqual(["C2", "C3"].map(calculateWorkbook(monthWorkbook.sheets, 0, date1904)), [date1904 ? 43889 : 45351, "#VALUE!"]);
  }
  const dateWorkbook = importWorkbook(dateBytes, zip, dom.window.DOMParser);
  assert.equal(dateWorkbook.date1904, true);
  assert.equal(dateWorkbook.sheets[0].formats.A1, "date");
  assert.equal(calculateWorkbook(dateWorkbook.sheets, 0, dateWorkbook.date1904)("A1"), 43889);
  const sheets = [{ name: "Sales & costs", cells: { A1: "10", A2: "20", A3: "=SUM(A1:A2)", B1: "001", B2: "'=literal" }, formats: { A1: "integer", A2: "scientific", A3: "number", C1: "percent" } }, { name: "Notes", cells: { A1: 'Quotes and <symbols> "work"' }, formats: {} }];
  const validation = { C4: ["Ready", "On hold"], C5: ["Ready", "On hold"] };
  const filter = { range: "A1:B3", column: "A", value: "20" };
  const chart = parseChartRange("A1:B3");
  const conditionalRule = { range: "A1:A3", operator: "greaterThan", threshold: 10, color: "green" };
  const styles = { A3: { bold: true, italic: true, font: "Georgia", size: 14, align: "right", color: "2543A0", fill: "FFE5AA", border: true } };
  const print = { range: "A1:B3", paper: "letter", orientation: "landscape", grid: true, repeat: true, scale: 75,
    margins: { top: 5, right: 20, bottom: 15, left: 40 } };
  const rowHeights = { 4: 88, 5: 24 };
  const columnWidths = { 2: 210, 3: 64 };
  const bytes = exportWorkbook([{ ...sheets[0], freezeFirstRow: true, freezeFirstColumn: true, zoomPercent: 125, hideHeadings: true, hideGridlines: true, hiddenRows: [4], hiddenColumns: [2], rowHeights, columnWidths, validation, filter, chart, conditionalRule, styles, print }, { ...sheets[1], hidden: true }], zip);
  const { sheets: imported } = importWorkbook(bytes, zip, dom.window.DOMParser);
  assert.deepEqual(imported.map(({ name, cells, formats }) => ({ name, cells, formats })), sheets);
  assert.equal(calculateSheet(imported[0].cells)("A3"), 30);
  assert.equal(imported[0].freezeFirstRow, true);
  assert.equal(imported[0].freezeFirstColumn, true);
  const largerPanes = exportWorkbook([{ ...sheets[0], frozenRows: 3, frozenColumns: 2 }], zip);
  const largerPanesSheet = importWorkbook(largerPanes, zip, dom.window.DOMParser).sheets[0];
  assert.equal(largerPanesSheet.frozenRows, 3);
  assert.equal(largerPanesSheet.frozenColumns, 2);
  const panesXml = zip.strFromU8(zip.unzipSync(exportWorkbook([largerPanesSheet], zip))["xl/worksheets/sheet1.xml"]);
  assert.match(panesXml, /<pane xSplit="2" ySplit="3" topLeftCell="C4" activePane="bottomRight" state="frozen"\/>/);
  assert.equal(imported[0].zoomPercent, 125);
  assert.equal(imported[1].zoomPercent, 100);
  assert.equal(imported[0].hideHeadings, true);
  assert.equal(imported[0].hideGridlines, true);
  assert.deepEqual(imported[0].hiddenRows, [4]);
  assert.deepEqual(imported[0].hiddenColumns, [2]);
  assert.deepEqual(imported[0].rowHeights, rowHeights);
  assert.deepEqual(imported[0].columnWidths, columnWidths);
  assert.equal(imported[1].hideHeadings, false);
  assert.equal(imported[1].hideGridlines, false);
  assert.equal(imported[1].freezeFirstColumn, false);
  assert.match(zip.strFromU8(zip.unzipSync(bytes)["xl/worksheets/sheet1.xml"]), /<pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/);
  assert.equal(imported[1].freezeFirstRow, false);
  assert.equal(imported[1].hidden, true);
  assert.deepEqual(imported[0].validation, validation);
  assert.deepEqual(imported[0].filter, filter);
  assert.deepEqual(imported[0].chart, chart);
  assert.deepEqual(imported[0].conditionalRule, conditionalRule);
  assert.deepEqual(imported[0].styles, styles);
  assert.deepEqual(imported[0].print, print);
  const { sheets: reopened } = importWorkbook(exportWorkbook(linked, zip), zip, dom.window.DOMParser);
  assert.equal(reopened[0].cells.A1, linked[0].cells.A1);
  assert.equal(calculateWorkbook(reopened, 0)("A1"), 14);
  const parts = zip.unzipSync(bytes);
  assert.match(zip.strFromU8(parts["xl/worksheets/sheet1.xml"]), /<f>SUM\(A1:A2\)<\/f><v>30<\/v>/);
  assert.match(zip.strFromU8(parts["xl/worksheets/sheet1.xml"]), /<row r="3" hidden="1">/);
  const worksheet = zip.strFromU8(parts["xl/worksheets/sheet1.xml"]);
  parts["xl/worksheets/sheet1.xml"] = zip.strToU8(worksheet.replace("<filters>", '<filters blank="0">'));
  assert.deepEqual(importWorkbook(zip.zipSync(parts), zip, dom.window.DOMParser).sheets[0].filter, filter);
  parts["xl/worksheets/sheet2.xml"] = zip.strToU8(zip.strFromU8(parts["xl/worksheets/sheet2.xml"]).replace('r="A1"', 'r="AA1"'));
  assert.throws(() => importWorkbook(zip.zipSync(parts), zip, dom.window.DOMParser), /26-column/);
} finally {
  dom.window.close();
}
console.log("Excel workbook round trip, formulas, and input bounds passed.");
