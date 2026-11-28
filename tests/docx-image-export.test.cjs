const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

global.Node = { TEXT_NODE: 3, ELEMENT_NODE: 1 };
const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
assert.match(source, /function imageAtSelection\(selection = window\.getSelection\(\)\)/, "images can be targeted from the editor selection");
assert.match(source, /action: "image-properties"/);
assert.match(source, /image\.alt = \$\("#image-alt-text"\)\.value\.slice\(0, 300\)/, "image descriptions are editable");
assert.match(source, /image\.setAttribute\("width", String\(width\)\)/, "image dimensions are persisted in the document model");
assert.match(source, /alignmentBlock\.style\.textAlign = \$\("#image-alignment"\)\.value/, "image alignment is applied to its paragraph");
assert.match(html, /id="image-properties-dialog"[\s\S]*?id="image-alt-text"[\s\S]*?id="image-width-pixels"[\s\S]*?id="image-alignment"/);
const start = source.indexOf("  function wordXmlText(");
const end = source.indexOf("  async function exportDocx(", start);
assert.ok(start >= 0 && end > start, "DOCX serializer functions are present");
const ordinalStart = source.indexOf("  function parseOrderedListOrdinal(");
const ordinalEnd = source.indexOf("\n  function wordXmlText(", ordinalStart);
const sanitizerStart = source.indexOf("  function sanitizeDocxHtml(");
const sanitizerEnd = source.indexOf("\n  async function openSaved(", sanitizerStart);
assert.ok(ordinalStart >= 0 && ordinalEnd > ordinalStart && sanitizerStart >= 0 && sanitizerEnd > sanitizerStart, "list parser and DOCX HTML sanitizer are present");
const importDom = new JSDOM("");
const fontStart = source.indexOf("  const supportedFontFamilies =");
const fontEnd = source.indexOf("  const toolsets =", fontStart);
const sanitizerSource = source.slice(fontStart, fontEnd) + source.slice(ordinalStart, ordinalEnd) + "\n" + source.slice(sanitizerStart, sanitizerEnd) + "\nreturn sanitizeDocxHtml;";
const sanitizeDocxHtml = new Function("DOMParser", "document", "Node", sanitizerSource)(importDom.window.DOMParser, importDom.window.document, importDom.window.Node);
const sanitizedList = sanitizeDocxHtml('<ol start="0"><li value="0">Zero</li><li value="-2">Negative</li><li value="2147483648">Out of range</li></ol>');
assert.equal(sanitizedList.html, '<ol start="0"><li value="0">Zero</li><li value="-2">Negative</li><li>Out of range</li></ol>', "DOCX import keeps supported signed list ordinals and strips out-of-range values");
const recoveryStart = source.indexOf("  function recoverWordStructures(");
const recoveryEnd = source.indexOf("  function recoverWordNotes(", recoveryStart);
const recoverStructures = new Function("DOMParser", "NodeFilter", source.slice(recoveryStart, recoveryEnd) +
  "\nreturn recoverWordStructures;")(importDom.window.DOMParser, importDom.window.NodeFilter);
const runToken = "ADIGUNSTRUCT" + "a".repeat(32) + "Z0END";
const recoveredRun = recoverStructures("<h2><strong><em><u>" + runToken + "</u></em></strong></h2>", new Map([
  [runToken, { kind: "text-style", text: "Review <draft> & notes", fontFamily: "Georgia", fontSize: "14pt", textColor: "#C00000", highlightColor: "#FFFF00" }],
]));
const formattedRun = new importDom.window.DOMParser()
  .parseFromString(sanitizeDocxHtml(recoveredRun).html, "text/html").querySelector("h2 strong em u span");
assert.equal(formattedRun.textContent, "Review <draft> & notes");
assert.equal(formattedRun.style.fontFamily, "Georgia");
assert.equal(formattedRun.style.fontSize, "14pt");
assert.equal(formattedRun.dataset.textColor, "#C00000");
assert.equal(formattedRun.dataset.highlightColor, "#FFFF00");
assert.equal(sanitizeDocxHtml('<p><span data-font-family="Unknown" data-font-size="99pt" data-highlight-color="transparent">Text</span></p>').html,
  "<p>Text</p>", "unsupported formatting is removed while the underlying text is kept");

const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/S2sAAAAASUVORK5CYII=";
const src = `data:image/png;base64,${png}`;
const image = () => ({
  nodeType: 1, tagName: "IMG", children: [], childNodes: [], naturalWidth: 2, naturalHeight: 1,
  getAttribute(name) { return ({ src, alt: "Diagram & plan" })[name] || null; },
});
const paragraph = (child, attrs = {}) => ({
  nodeType: 1, tagName: "P", children: [child], childNodes: [child], style: { textAlign: "" }, textContent: "",
  getAttribute(name) { return attrs[name] || null; },
  closest() { return null; },
});

const tableCell = (textValue, spans = {}) => {
  const child = { nodeType: Node.TEXT_NODE, nodeValue: textValue };
  const block = paragraph(child);
  const attributes = { ...spans };
  return {
    nodeType: 1, tagName: "TD", children: [block], childNodes: [block],
    colSpan: Number(attributes.colspan) || 1, rowSpan: Number(attributes.rowspan) || 1,
    getAttribute(name) { return Object.hasOwn(attributes, name) ? String(attributes[name]) : null; },
    closest() { return null; },
  };
};
const verticalTable = (() => {
  const tbody = { tagName: "TBODY" };
  const table = {
    tagName: "TABLE", children: [tbody], childNodes: [tbody], rows: [],
    querySelectorAll(selector) { return selector === "tr" ? this.rows : []; },
  };
  const row = (cells) => ({
    tagName: "TR", children: cells, parentElement: tbody,
    closest(selector) { return selector === "table" ? table : null; },
  });
  table.rows.push(
    row([tableCell("Merged top", { rowspan: 2 }), tableCell("Top right")]),
    row([tableCell("Bottom right")]),
  );
  tbody.children = table.rows;
  return table;
})();
const pageBreak = { nodeType: 1, tagName: "HR", children: [], childNodes: [], textContent: "", getAttribute(name) { return name === "data-page-break" ? "true" : null; } };
const fontText = { nodeType: Node.TEXT_NODE, nodeValue: "Georgia type" };
const fontSpan = { nodeType: 1, tagName: "SPAN", children: [fontText], childNodes: [fontText], style: { fontFamily: "Georgia", fontSize: "14pt" }, getAttribute(name) { return ({ "data-font-family": "Georgia", "data-font-size": "14pt", "data-text-color": "#C00000", "data-highlight-color": "#FFFF00" })[name] || null; } };
const revisionText = (value) => ({ nodeType: Node.TEXT_NODE, nodeValue: value });
const insertionText = revisionText("new wording");
const deletionText = revisionText("old wording");
const insertion = { nodeType: 1, tagName: "INS", children: [insertionText], childNodes: [insertionText], style: {}, getAttribute(name) { return ({ "data-revision-id": "rev-ins-1", "data-revision-author": "Reviewer", "data-revision-created-at": "1762992000000" })[name] || null; } };
const deletion = { nodeType: 1, tagName: "DEL", children: [deletionText], childNodes: [deletionText], style: {}, getAttribute(name) { return ({ "data-revision-id": "rev-del-1", "data-revision-author": "Reviewer", "data-revision-created-at": "1762992000000" })[name] || null; } };
const heading = (level, value) => {
  const child = { nodeType: Node.TEXT_NODE, nodeValue: value };
  return { nodeType: 1, tagName: `H${level}`, children: [child], childNodes: [child], style: { textAlign: "" }, textContent: value, getAttribute() { return null; }, closest() { return null; } };
};
const exportElement = (tagName, children = [], attributes = {}) => {
  const element = {
    nodeType: 1, tagName, childNodes: children, style: { textAlign: "" },
    get children() { return this.childNodes.filter((child) => child.nodeType === Node.ELEMENT_NODE); },
    get textContent() { return this.childNodes.map((child) => child.nodeType === Node.TEXT_NODE ? child.nodeValue : child.textContent).join(""); },
    getAttribute(name) { return Object.hasOwn(attributes, name) ? String(attributes[name]) : null; }, closest() { return null; },
    cloneNode() { return exportElement(tagName, this.childNodes.map((child) => child.nodeType === Node.TEXT_NODE ? { nodeType: Node.TEXT_NODE, nodeValue: child.nodeValue } : child.cloneNode(true)), attributes); },
    remove() { const siblings = this.parentElement?.childNodes; const index = siblings?.indexOf(this) ?? -1; if (index >= 0) siblings.splice(index, 1); this.parentElement = null; },
  };
  children.forEach((child) => { if (child.nodeType === Node.ELEMENT_NODE) child.parentElement = element; });
  return element;
};
const makeListItem = (value, nested = [], attributes = {}) => exportElement("LI", [{ nodeType: Node.TEXT_NODE, nodeValue: value }, ...nested], attributes);
const nestedLists = exportElement("UL", [makeListItem("Outer bullet", [exportElement("UL", [makeListItem("Inner bullet", [exportElement("OL", [makeListItem("Nested number")], { start: 3 })])])])]);
const firstOrderedList = exportElement("OL", [
  makeListItem("First sequence item"),
  makeListItem("Reset to eight", [], { value: 8 }),
  makeListItem("Continues at nine"),
  makeListItem("Reset to zero", [], { value: 0 }),
  makeListItem("Continues at one"),
  makeListItem("Reset to negative two", [], { value: -2 }),
  makeListItem("Continues at negative one"),
]);
const secondOrderedList = exportElement("OL", [makeListItem("Restarted sequence item")], { start: 5 });
const root = { children: [{ tagName: "DIV", children: [paragraph(image()), pageBreak, paragraph(image()), paragraph(fontSpan, { "data-indent-level": "2", "data-line-spacing": "1.5", "data-paragraph-spacing": "12" }), paragraph(insertion), paragraph(deletion), heading(4, "Fourth-level heading"), heading(5, "Fifth-level heading"), heading(6, "Sixth-level heading"), nestedLists, firstOrderedList, secondOrderedList, verticalTable] }] };
const page = { classList: { contains() { return false; } } };
const factory = new Function("Node", "editor", "title", "atob", "$", "pageNumbersEnabled", "pageHeaderText", "pageFooterText", `${source.slice(ordinalStart, ordinalEnd)}\n${source.slice(start, end)}; return { makeWordPackage, makeStoredZip, setPageNumbers(value) { pageNumbersEnabled = value; }, setHeaderFooter(header, footer) { pageHeaderText = header; pageFooterText = footer; } };`);
const { makeWordPackage, makeStoredZip, setPageNumbers, setHeaderFooter } = factory(Node, root, () => "Image export QA", atob, () => page, true, "Project & scope", "Confidential");
const result = makeWordPackage(root);
assert.deepEqual(result.unsupported, []);
const footnote = exportElement("SPAN", [], { "data-footnote-text": "Check A & B" });
const endnote = exportElement("SPAN", [], { "data-footnote-text": "See appendix\nSecond line", "data-footnote-kind": "endnote" });
const notePackage = makeWordPackage(exportElement("DIV", [paragraph(footnote), paragraph(endnote)])).files;
assert.match(notePackage["word/document.xml"], /<w:footnoteReference w:id="1"\/>/);
assert.match(notePackage["word/footnotes.xml"], /Check A &amp; B/);
assert.match(notePackage["word/_rels/document.xml.rels"], /relationships\/footnotes" Target="footnotes.xml"/);
assert.match(notePackage["word/document.xml"], /<w:endnoteReference w:id="1"\/>/);
assert.match(notePackage["word/document.xml"], /<w:endnotePr><w:numFmt w:val="lowerRoman"\/><\/w:endnotePr>/);
assert.match(notePackage["word/endnotes.xml"], /See appendix<\/w:t><w:br\/><w:t xml:space="preserve">Second line/);
assert.match(notePackage["word/_rels/document.xml.rels"], /relationships\/endnotes" Target="endnotes.xml"/);
assert.match(notePackage["[Content_Types].xml"], /footnotes\.xml[\s\S]+endnotes\.xml/);
const recoverNotes = new Function("DOMParser", source.slice(source.indexOf("  function recoverWordNotes("), sanitizerStart) +
  "\nreturn recoverWordNotes;")(importDom.window.DOMParser);
const importedNote = sanitizeDocxHtml(recoverNotes('<p>Reference<sup><a href="#endnote-1">[1]</a></sup></p>' +
  '<ol><li id="endnote-1"><p>See appendix<br>Second line<a href="#endnote-ref-1">↑</a></p></li></ol>')).html;
assert.match(importedNote, /data-footnote-text="See appendix\nSecond line" data-footnote-kind="endnote"/);
const equation = exportElement("SPAN", [], {
  "data-equation-kind": "fraction", "data-equation-first": "a < b", "data-equation-second": "2",
});
const equationXml = makeWordPackage(exportElement("DIV", [paragraph(equation)])).files["word/document.xml"];
assert.match(equationXml, /<m:oMath [^>]+><m:f><m:num><m:r><m:t xml:space="preserve">a &lt; b<\/m:t><\/m:r><\/m:num><m:den>/);
const sectionRule = exportElement("HR", [], { "data-page-break": "true", "data-section-break": "nextPage" });
const sectionXml = makeWordPackage(exportElement("DIV", [paragraph(footnote), sectionRule, paragraph(equation)])).files["word/document.xml"];
assert.match(sectionXml, /<w:p><w:pPr><w:sectPr>[\s\S]*?<w:type w:val="nextPage"\/>[\s\S]*?<\/w:sectPr><\/w:pPr><\/w:p>/);
assert.equal((sectionXml.match(/<w:sectPr>/g) || []).length, 2);
assert.doesNotMatch(sectionXml, /<w:br w:type="page"\/>/);
const headingDocumentXml = result.files["word/document.xml"];
const headingStylesXml = result.files["word/styles.xml"];
for (const level of [4, 5, 6]) {
  assert.match(headingDocumentXml, new RegExp(`<w:pStyle w:val="Heading${level}"`), `Heading ${level} keeps its semantic DOCX paragraph style`);
  assert.match(headingDocumentXml, new RegExp(`<w:t>${["Fourth", "Fifth", "Sixth"][level - 4]}-level heading<\\/w:t>`), `Heading ${level} text is preserved`);
  assert.match(headingStylesXml, new RegExp(`<w:style w:type="paragraph" w:styleId="Heading${level}">`), `Heading ${level} has a declared DOCX style`);
}
for (const level of [1, 2, 3, 4, 5, 6]) {
  const style = headingStylesXml.match(new RegExp(`<w:style w:type="paragraph" w:styleId="Heading${level}">([\\s\\S]*?)<\\/w:style>`));
  assert.match(style?.[1] || "", /<w:keepNext\/>/, `Heading ${level} stays with the paragraph that follows it`);
}
const listParagraphs = [...headingDocumentXml.matchAll(new RegExp('<w:numPr><w:ilvl w:val="(\\d+)"/><w:numId w:val="(\\d+)"/></w:numPr>', "g"))];
assert.deepEqual(listParagraphs.map((match) => [match[1], match[2]]), [["0", "1"], ["1", "2"], ["2", "3"], ["0", "4"], ["0", "5"], ["0", "5"], ["0", "6"], ["0", "6"], ["0", "7"], ["0", "7"], ["0", "8"]], "nested list depth is preserved and ordered lists retain signed starts and resets");
const numberingXml = result.files["word/numbering.xml"];
for (const abstractNumId of [0, 1]) {
  const abstract = numberingXml.match(new RegExp(`<w:abstractNum w:abstractNumId="${abstractNumId}">([\\s\\S]*?)</w:abstractNum>`));
  assert.equal([...(abstract?.[1] || "").matchAll(new RegExp("<w:lvl\\b", "g"))].length, 9, "each numbering type declares nine levels");
}
assert.ok(numberingXml.includes('<w:lvl w:ilvl="2"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%3."/>'), "numbering definitions include the matching depth placeholder");
for (const [numId, abstractNumId] of [[1, 0], [2, 0], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1]]) {
  assert.match(numberingXml, new RegExp(`<w:num w:numId="${numId}"><w:abstractNumId w:val="${abstractNumId}"/>`), `list numbering instance ${numId} uses the matching list type`);
}
assert.ok(numberingXml.includes('<w:num w:numId="5"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="8"/></w:lvlOverride></w:num>'), "list-item value resets are preserved in DOCX numbering overrides");
assert.ok(numberingXml.includes('<w:num w:numId="3"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="2"><w:startOverride w:val="3"/></w:lvlOverride></w:num>'), "nested ordered-list starts override their own list level");
assert.ok(numberingXml.includes('<w:num w:numId="6"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="0"/></w:lvlOverride></w:num>'), "zero list-item resets are preserved in DOCX numbering");
assert.ok(numberingXml.includes('<w:num w:numId="7"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="-2"/></w:lvlOverride></w:num>'), "negative list-item resets are preserved in DOCX numbering");
assert.ok(numberingXml.includes('<w:num w:numId="8"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="5"/></w:lvlOverride></w:num>'), "subsequent ordered lists keep their own starts after signed list-item resets");
const zipBlob = makeStoredZip(result.files);

zipBlob.arrayBuffer().then(async (arrayBuffer) => {
  const buffer = Buffer.from(arrayBuffer);
  const entries = new Map();
  const view = new DataView(arrayBuffer);
  let offset = 0;
  while (offset + 30 <= buffer.length && view.getUint32(offset, true) === 0x04034b50) {
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const name = buffer.toString("utf8", nameStart, nameStart + nameLength);
    entries.set(name, buffer.subarray(dataStart, dataStart + size));
    offset = dataStart + size;
  }
  assert.equal(entries.size, 11, "one deduplicated media part, header, and footer are included");
  assert.match(entries.get("word/header1.xml").toString("utf8"), /Project &amp; scope/);
  assert.match(entries.get("word/footer1.xml").toString("utf8"), /Confidential/);
  assert.match(entries.get("word/footer1.xml").toString("utf8"), /w:fldSimple w:instr="PAGE"/);
  assert.match(entries.get("word/_rels/document.xml.rels").toString("utf8"), /relationships\/header" Target="header1.xml"/);
  assert.match(entries.get("[Content_Types].xml").toString("utf8"), /PartName="\/word\/header1.xml"/);
  assert.match(entries.get("word/document.xml").toString("utf8"), /w:footerReference w:type="default" r:id="rId\d+"/);
  assert.match(entries.get("word/_rels/document.xml.rels").toString("utf8"), /relationships\/footer" Target="footer1.xml"/);
  assert.match(entries.get("[Content_Types].xml").toString("utf8"), /PartName="\/word\/footer1.xml"/);
  assert.deepEqual(entries.get("word/media/image1.png"), Buffer.from(png, "base64"));
  const documentXml = entries.get("word/document.xml").toString("utf8");
  assert.match(documentXml, /<w:sz w:val="28"\/>/, "selected font sizes export as Word run properties");
  assert.equal((documentXml.match(/<wp:inline/g) || []).length, 2);
  assert.match(documentXml, /<w:br w:type="page"\/>/);
  assert.match(documentXml, /cx="19050" cy="9525"/);
  assert.match(documentXml, /Diagram &amp; plan/);
  assert.match(documentXml, /<w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"\/>/);
  assert.match(documentXml, /<w:color w:val="C00000"\/>/);
  assert.match(documentXml, /<w:highlight w:val="yellow"\/>/);
  assert.match(documentXml, /<w:spacing w:line="360" w:lineRule="auto" w:after="240"\/>/);
  assert.match(documentXml, /<w:ind w:left="1440"\/>/);
  assert.match(documentXml, /<w:ins w:id="1" w:author="Reviewer" w:date="2025-11-13T00:00:00.000Z"><w:r><w:t>new wording<\/w:t><\/w:r><\/w:ins>/);
  assert.match(documentXml, /<w:del w:id="2" w:author="Reviewer" w:date="2025-11-13T00:00:00.000Z"><w:r><w:delText>old wording<\/w:delText><\/w:r><\/w:del>/);
  assert.equal((documentXml.match(/<w:gridCol\b/g) || []).length, 2, "vertical spans reserve their grid column");
  assert.match(documentXml, /<w:vMerge w:val="restart"\/>/);
  assert.match(documentXml, /<w:vMerge\/>/);

  assert.equal((entries.get("word/_rels/document.xml.rels").toString("utf8").match(/relationships\/image/g) || []).length, 1);
  assert.match(entries.get("[Content_Types].xml").toString("utf8"), /Extension="png" ContentType="image\/png"/);
  setPageNumbers(false);
  const withHeaderFooterNoPageNumber = makeWordPackage(root);
  assert.equal(Object.hasOwn(withHeaderFooterNoPageNumber.files, "word/footer1.xml"), true, "text footer remains when page numbering is off");
  assert.doesNotMatch(withHeaderFooterNoPageNumber.files["word/footer1.xml"], /w:fldSimple/);
  setHeaderFooter("", "");
  const withoutHeaderFooter = makeWordPackage(root);
  assert.equal(Object.hasOwn(withoutHeaderFooter.files, "word/header1.xml"), false, "header is omitted when empty");
  assert.equal(Object.hasOwn(withoutHeaderFooter.files, "word/footer1.xml"), false, "footer is omitted when empty and numbering is off");
  assert.doesNotMatch(withoutHeaderFooter.files["word/document.xml"], /w:(?:header|footer)Reference/);
  const conversionPackage = makeWordPackage(root, { paper: "letter", orientation: "landscape", margins: "narrow", pageNumbers: false, header: "", footer: "" });
  const conversionDocumentXml = conversionPackage.files["word/document.xml"];
  assert.match(conversionDocumentXml, /<w:pgSz w:w="15840" w:h="12240" w:orient="landscape"\/>/);
  assert.match(conversionDocumentXml, /<w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/);
  assert.doesNotMatch(conversionDocumentXml, /w:(?:header|footer)Reference/);
  assert.equal(Object.hasOwn(conversionPackage.files, "word/header1.xml"), false);
  assert.equal(Object.hasOwn(conversionPackage.files, "word/footer1.xml"), false);
  const contentsRoot = importDom.window.document.createElement("div");
  contentsRoot.innerHTML = '<ol data-generated-toc="true"><li>Stale entry</li></ol><h1>Plan &amp; scope</h1><h3>Details</h3><h3>Details</h3><ol><li>Ordinary list</li></ol>';
  const contentsPackage = makeWordPackage(contentsRoot, { paper: "letter", orientation: "portrait", margins: "normal" }).files;
  const contentsXml = contentsPackage["word/document.xml"];
  assert.match(contentsXml, /fldCharType="begin" w:dirty="true"[\s\S]+TOC \\o "1-6" \\h \\z[\s\S]+fldCharType="separate"[\s\S]+fldCharType="end"/);
  for (const id of [1, 2, 3]) {
    assert.ok(contentsXml.includes('<w:hyperlink w:anchor="AdigunContents' + id + '"'));
    assert.ok(contentsXml.includes('<w:bookmarkStart w:id="' + id + '" w:name="AdigunContents' + id + '"/>'));
    assert.ok(contentsXml.includes('<w:bookmarkEnd w:id="' + id + '"/>'));
  }
  assert.doesNotMatch(contentsXml, /Stale entry/);
  const mammothModule = { exports: {} };
  const mammothBundle = fs.readFileSync(path.join(__dirname, "../assets/vendor/mammoth.browser.min.js"), "utf8");
  new Function("module", "exports", mammothBundle)(mammothModule, mammothModule.exports);
  const mammoth = mammothModule.exports;
  const generatedBytes = await makeStoredZip(contentsPackage).arrayBuffer();
  const converted = await mammoth.convertToHtml({ arrayBuffer: generatedBytes }, {
    styleMap: Array.from({ length: 9 }, (_, index) => "p.TOC" + (index + 1) + " => ol.adigun-imported-contents > li:fresh"),
  });
  const restored = sanitizeDocxHtml(converted.value).html;
  assert.match(restored, /<ol data-generated-toc="true"><li>Plan &amp; scope<\/li><li>Details<\/li><li>Details<\/li><\/ol>/);
  assert.match(restored, /<ol><li>Ordinary list<\/li><\/ol>/);
  process.stdout.write("DOCX export tests passed: page fields, conversion page setup, PNG media, DrawingML, formatting, dimensions, alt text and vertical table merges.\n");
}).catch((error) => { process.stderr.write(`${error.stack}\n`); process.exitCode = 1; });

