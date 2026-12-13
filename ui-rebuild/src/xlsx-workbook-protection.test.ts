import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {importSheetXlsx,exportSheetWorkbookXlsx} from './sheets-xlsx.ts';
import {SheetHistory} from './sheets-history.ts';
import {publishSheetWorkbook} from './sheets-publish-workbook.ts';
import {normalizeSheetWorkbook} from './sheets-workbook.ts';
import {makeDoc,isFileDoc} from './model.ts';
import {makeXlsxSource} from './xlsx-source.ts';
Object.assign(globalThis,{DOMParser:new JSDOM('').window.DOMParser});
const original=new Uint8Array(readFileSync(new URL('../tests/fixtures/independent-inert-protection.xlsx',import.meta.url)));
function variant(marker:string){const parts=unzipSync(original),xml=strFromU8(parts['xl/workbook.xml']);assert.ok(xml.includes('<workbookProtection/>'));parts['xl/workbook.xml']=strToU8(xml.replace('<workbookProtection/>',marker));return zipSync(parts,{level:6});}
const noMarker=()=>importSheetXlsx(variant(''));
test('genuine original openpyxl V1 empty marker opens identically to the unprotected workbook',()=>{
 const before=original.slice(),book=importSheetXlsx(original);assert.deepEqual(book,noMarker());assert.deepEqual(original,before);assert.deepEqual(book.worksheets.map(sheet=>sheet.name),['Ledger',"Other's Sheet"]);assert.equal(book.worksheets[0].cells.A2,'2');assert.equal(book.worksheets[0].cellTypes.A2,'string');assert.equal(book.worksheets[0].cellTypes.A3,'boolean');assert.equal(book.worksheets[0].cells.A7,'00123');assert.equal(book.worksheets[0].cells.C1,'=IF(TRUE,1,0)');assert.ok(book.worksheets.every(sheet=>!Object.keys(sheet.formulaCaches).length));
});
test('known absent or schema-valid false lock flags are inert, including XML whitespace normalization',()=>{
 const expected=noMarker();for(const marker of ['<workbookProtection/>','<workbookProtection></workbookProtection>','<workbookProtection> \t\r\n </workbookProtection>','<workbookProtection lockStructure="0"/>','<workbookProtection lockWindows="false"/>','<workbookProtection lockRevision="0"/>','<workbookProtection lockStructure="false" lockWindows="0" lockRevision="false"/>','<workbookProtection lockStructure=" &#x9;false&#xA; " lockWindows=" 0 "/>'])assert.deepEqual(importSheetXlsx(variant(marker)),expected,marker);
});
test('namespace declarations are structural but namespaced security attributes and lookalikes refuse',()=>{
 const expected=noMarker();for(const marker of ['<workbookProtection xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"/>','<x:workbookProtection xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main" lockStructure="false"/>','<workbookProtection xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/>','<workbookProtection xmlns:unused="urn:unused-structural-declaration"/>'])assert.deepEqual(importSheetXlsx(variant(marker)),expected,marker);
 for(const marker of ['<WorkbookProtection/>','<workbookprotection/>','<x:workbookProtection xmlns:x="urn:unknown"/>','<workbookProtection xmlns="urn:unknown"/>','<workbookProtection xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main" x:lockStructure="false"/>','<workbookProtection xmlns:x="urn:unknown" x:token=""/>','<wrapper><workbookProtection/></wrapper>'])assert.throws(()=>importSheetXlsx(variant(marker)),/protection metadata/,marker);
});
test('every true lock and malformed boolean refuses instead of silently becoming false',()=>{
 for(const flag of ['lockStructure','lockWindows','lockRevision'])for(const value of ['true','1',' true ','','yes','2','00','FALSE','False','f alse','&#xA0;false&#xA0;'])assert.throws(()=>importSheetXlsx(variant('<workbookProtection '+flag+'="'+value+'"/>')),/protection metadata/,flag+'='+value);
});
test('all credential and unknown security attributes refuse even when empty and flags are false',()=>{
 const fields=['workbookPassword','workbookPasswordCharacterSet','revisionsPassword','revisionsPasswordCharacterSet','revisionsAlgorithmName','revisionsHashValue','revisionsSaltValue','revisionsSpinCount','workbookAlgorithmName','workbookHashValue','workbookSaltValue','workbookSpinCount','algorithmName','hashValue','saltValue','spinCount','userName','unknownFlag'];
 for(const field of fields)for(const value of ['', '0','ABCD'])assert.throws(()=>importSheetXlsx(variant('<workbookProtection lockStructure="false" '+field+'="'+value+'"/>')),/protection metadata/,field+'='+value);
});
test('duplicate markers, children, comments, CDATA, processing instructions and non-whitespace content refuse',()=>{
 for(const marker of ['<workbookProtection/><workbookProtection/>','<workbookProtection/><x:workbookProtection xmlns:x="urn:unknown"/>','<workbookProtection><unknown/></workbookProtection>','<workbookProtection><workbookProtection/></workbookProtection>','<workbookProtection>active</workbookProtection>','<workbookProtection><!-- unknown metadata --></workbookProtection>','<workbookProtection><![CDATA[ ]]></workbookProtection>','<workbookProtection><?security token?></workbookProtection>'])assert.throws(()=>importSheetXlsx(variant(marker)),/protection metadata/,marker);
});
test('file-sharing reservations, worksheet protection and other workbook security guards remain strict',()=>{
 for(const marker of ['<fileSharing/>','<fileSharing readOnlyRecommended="false"/>','<externalReferences/>','<extLst/>','<definedNames><definedName name="secret">Ledger!A1</definedName></definedNames>'])assert.throws(()=>importSheetXlsx(variant(marker)));
 const parts=unzipSync(original);parts['xl/worksheets/sheet1.xml']=strToU8(strFromU8(parts['xl/worksheets/sheet1.xml']).replace('</worksheet>','<sheetProtection sheet="0"/></worksheet>'));assert.throws(()=>importSheetXlsx(zipSync(parts,{level:6})),/protection/);
});
test('accepted metadata preserves typed edit/history/native/XLSX/source bytes and omits only inert marker on export',()=>{
 const book=importSheetXlsx(original),sheet=book.worksheets[0],history=new SheetHistory(sheet.cells,{},sheet.cellFormats,{cellTypes:sheet.cellTypes,formulaCaches:sheet.formulaCaches,formatCodes:sheet.formatCodes});
 const cells=history.editCell('A4','3')!,edited=publishSheetWorkbook(book,cells,history.formats,history.metadata!);assert.equal(edited.worksheets[0].cellTypes.A2,'string');assert.equal(edited.worksheets[0].cells.A2,'2');assert.equal(edited.worksheets[0].cellTypes.A3,'boolean');assert.equal(edited.worksheets[0].cells.C1,'=IF(TRUE,1,0)');assert.deepEqual(edited.worksheets[0].cellFormats,sheet.cellFormats);
 const doc=makeDoc('sheets','Inert metadata.xlsx',true);doc.cells=edited.worksheets[0].cells;doc.cellFormats=edited.worksheets[0].cellFormats;doc.workbook=edited;doc.xlsxSource=makeXlsxSource(original,'independent-inert-protection.xlsx');const native=JSON.parse(JSON.stringify(doc));assert.equal(isFileDoc(native),true);assert.deepEqual(native.xlsxSource,doc.xlsxSource);assert.deepEqual(Buffer.from(native.xlsxSource.data,'base64'),Buffer.from(original));
 const bytes=exportSheetWorkbookXlsx(edited),again=importSheetXlsx(bytes);assert.deepEqual(again.worksheets.map(s=>s.cells),edited.worksheets.map(s=>s.cells));assert.deepEqual(again.worksheets.map(s=>s.cellTypes),edited.worksheets.map(s=>s.cellTypes));assert.doesNotMatch(strFromU8(unzipSync(bytes)['xl/workbook.xml']),/workbookProtection/);assert.ok(again.worksheets.every(s=>!Object.keys(s.formulaCaches).length));
 const undone=history.undo()!;assert.deepEqual(normalizeSheetWorkbook(publishSheetWorkbook(edited,undone.cells,undone.formats,undone.metadata!)),book);
});
