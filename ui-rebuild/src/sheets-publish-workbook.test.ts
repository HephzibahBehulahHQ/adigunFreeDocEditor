import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {importSheetXlsx,exportSheetWorkbookXlsx} from './sheets-xlsx.ts';
import {normalizeSheetWorkbook} from './sheets-workbook.ts';
import {displayWorkbookCell} from './sheets-workbook-display.ts';
import {SheetHistory} from './sheets-history.ts';
import {publishSheetWorkbook} from './sheets-publish-workbook.ts';

Object.assign(globalThis,{DOMParser:new JSDOM('').window.DOMParser});
function fixture(){const book=importSheetXlsx(new Uint8Array(readFileSync(new URL('../tests/fixtures/independent-typed-workbook.xlsx',import.meta.url))));book.activeSheet=0;for(const sheet of book.worksheets){sheet.cells.D10='=IF(A4>1,1,0)';sheet.cellTypes.D10='formula';sheet.formulaCaches.D10={type:'number',value:'1'};}return normalizeSheetWorkbook(book)}
function history(book:ReturnType<typeof fixture>){const s=book.worksheets[book.activeSheet];return new SheetHistory(s.cells,{},s.cellFormats,{cellTypes:s.cellTypes,formulaCaches:s.formulaCaches,formatCodes:s.formatCodes})}

test('format and undo preserve current caches, exact saved workbook, native and XLSX unsupported displays',()=>{
 const saved=fixture(),original=JSON.stringify(saved),h=history(saved);
 const changed=h.replaceFormats({...h.formats,A1:{...h.formats.A1,bold:true}},h.metadata)!;
 const formatted=publishSheetWorkbook(saved,changed.cells,changed.formats,changed.metadata!);
 for(let index=0;index<2;index++)assert.equal(displayWorkbookCell(formatted,index,'D10').value,'1');
 const undo=h.undo()!,restored=publishSheetWorkbook(formatted,undo.cells,undo.formats,undo.metadata!);
 assert.deepEqual(restored,saved);assert.equal(JSON.stringify(restored),original,'existing full workbook dirty comparison becomes clean');
 for(const reopened of [normalizeSheetWorkbook(JSON.parse(JSON.stringify(restored))),importSheetXlsx(exportSheetWorkbookXlsx(restored))]){
  for(let index=0;index<2;index++){assert.deepEqual(reopened.worksheets[index].formulaCaches,saved.worksheets[index].formulaCaches);assert.equal(displayWorkbookCell(reopened,index,'D10').value,'1');}
  assert.deepEqual(reopened.worksheets[0].formatCodes,saved.worksheets[0].formatCodes);
 }
 assert.equal(JSON.stringify(saved),original,'publication never mutates its input');
});
test('value and type changes invalidate globally; stale history cannot resurrect caches during later formatting or undo',()=>{
 const saved=fixture(),h=history(saved),stale=h.metadata!;
 const changed=h.editCell('A4','4')!;let current=publishSheetWorkbook(saved,changed,h.formats,h.metadata!);
 assert.ok(current.worksheets.every(sheet=>Object.keys(sheet.formulaCaches).length===0));
 const format=h.replaceFormats({...h.formats,A1:{bold:true}},stale)!;
 current=publishSheetWorkbook(current,format.cells,format.formats,format.metadata!);
 const undo=h.undo()!;current=publishSheetWorkbook(current,undo.cells,undo.formats,undo.metadata!);
 assert.ok(current.worksheets.every(sheet=>Object.keys(sheet.formulaCaches).length===0));
 const typeOnly=publishSheetWorkbook(saved,saved.worksheets[0].cells,saved.worksheets[0].cellFormats,{...stale,cellTypes:{...stale.cellTypes,A4:'string'}});
 assert.ok(typeOnly.worksheets.every(sheet=>Object.keys(sheet.formulaCaches).length===0));
});
test('another worksheet edit invalidates caches despite archived format history and number code changes',()=>{
 const saved=fixture(),h=history(saved),format=h.replaceFormats({...h.formats,A1:{bold:true}},h.metadata)!;
 let current=publishSheetWorkbook(saved,format.cells,format.formats,format.metadata!);current={...current,activeSheet:1};
 const other=history(current),edit=other.editCell('A1','8')!;current=publishSheetWorkbook(current,edit,other.formats,other.metadata!);current={...current,activeSheet:0};
 const undo=h.undo()!;current=publishSheetWorkbook(current,undo.cells,undo.formats,undo.metadata!);
 assert.ok(current.worksheets.every(sheet=>Object.keys(sheet.formulaCaches).length===0));
 const codes=publishSheetWorkbook(saved,h.cells,h.formats,{...h.metadata!,formatCodes:{...h.metadata!.formatCodes,C2:'builtin:0'}});
 assert.deepEqual(codes.worksheets.map(s=>s.formulaCaches),saved.worksheets.map(s=>s.formulaCaches));assert.equal(codes.worksheets[0].formatCodes!.C2,'builtin:0');
});
