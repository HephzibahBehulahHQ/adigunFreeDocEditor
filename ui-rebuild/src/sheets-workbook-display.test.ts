import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {displayWorkbookCell} from './sheets-workbook-display.ts';
import {normalizeSheetWorkbook,syncWorkbookWorksheet,inferSheetCellType,type SheetWorkbook,type SheetCellType} from './sheets-workbook.ts';
import {importSheetXlsx,exportSheetWorkbookXlsx} from './sheets-xlsx.ts';
import {SheetHistory} from './sheets-history.ts';
import {publishSheetWorkbook} from './sheets-publish-workbook.ts';
import {calculate,makeDoc,isFileDoc} from './model.ts';
import {makeXlsxSource} from './xlsx-source.ts';
import {workbookForDocument} from './sheets-document-workbook.ts';
Object.assign(globalThis,{DOMParser:new JSDOM('').window.DOMParser});
function workbook(formula:string,cells:Record<string,string>={},types:Record<string,SheetCellType>={}):SheetWorkbook{
 const raw={...cells,Z100:formula};return normalizeSheetWorkbook({profile:'xlsx-bounded-v1',activeSheet:0,warnings:[],worksheets:[{id:'ledger',name:'Ledger',state:'visible',cells:raw,cellTypes:Object.fromEntries(Object.entries(raw).map(([key,value])=>[key,types[key]??inferSheetCellType(value)])),cellFormats:{},formulaCaches:{}},{id:'other',name:"Other's Sheet",state:'visible',cells:{A1:'4',A2:'00123',A3:'TRUE'},cellTypes:{A1:'number',A2:'string',A3:'boolean'},cellFormats:{},formulaCaches:{}}]});
}
const result=(formula:string,cells:Record<string,string>={},types:Record<string,SheetCellType>={})=>displayWorkbookCell(workbook(formula,cells,types),0,'Z100');
const value=(formula:string,cells:Record<string,string>={},types:Record<string,SheetCellType>={})=>result(formula,cells,types).value;
test('typed IF accepts exactly three arguments and recalculates numeric, boolean and blank conditions',()=>{
 for(const [condition,expected]of [['TRUE','yes'],['FALSE','no'],['TRUE()','yes'],['FALSE()','no'],['0','no'],['-2','yes'],['0.25','yes'],['A1','no'],['A2','yes'],['A3','no']])assert.equal(value('=IF('+condition+',"yes","no")',{A2:'TRUE',A3:'FALSE'}),expected,condition);
 for(const formula of ['=IF(TRUE,1)','=IF(TRUE,1,0,2)','=IF(TRUE,,0)','=IF(TRUE,1,)','=IF("TRUE",1,0)','=IF("2",1,0)','=IF(A1:A2,1,0)'])assert.equal(result(formula).source,'unavailable',formula);
});
test('numeric comparisons have lower precedence than arithmetic and support blank numeric operands',()=>{
 for(const [operator,expected]of [['=','no'],['<>','yes'],['<','yes'],['<=','yes'],['>','no'],['>=','no']])assert.equal(value('=IF(2'+operator+'3,"yes","no")'),expected);
 assert.equal(value('=IF(1+2*3>=7,8,9)'),'8');assert.equal(value('=IF((2+3)>4,8,9)'),'8');assert.equal(value('=IF(A1=0,8,9)'),'8');
 assert.equal(value('=IF(A1>=1,8,9)',{A1:'1'}),'8');assert.equal(value('=IF(A1>=1,8,9)',{A1:'0'}),'9');
 for(const formula of ['=IF("2"=2,1,0)','=IF(TRUE=TRUE,1,0)','=IF("a"="A",1,0)','=IF(1<2<3,1,0)'])assert.equal(result(formula).source,'unavailable',formula);
});
test('only the selected branch reads references and evaluates errors, calls and cycles',()=>{
 for(const expression of ['1/0','Z100',"'Missing Sheet'!A1",'UNSUPPORTED_FN(1/0)','UNKNOWN_NAME','#DIV/0!','2e9999']){
  assert.equal(value('=IF(TRUE,7,'+expression+')'),'7',expression);assert.equal(value('=IF(FALSE,'+expression+',8)'),'8',expression);
 }
 assert.equal(value('=IF(FALSE,7,1/0)'),'#DIV/0!');assert.equal(value('=IF(FALSE,7,Z100)'),'#CYCLE!');assert.equal(value("=IF(FALSE,7,'Missing Sheet'!A1)"),'#REF!');assert.equal(value('=IF(FALSE,7,#N/A)'),'#N/A');assert.equal(value('=IF(FALSE,7,2e9999)'),'#NUM!');
 assert.equal(result('=IF(FALSE,7,UNSUPPORTED_FN(1/0))').source,'unavailable');
 assert.equal(value('=IF(1/0,1,2)'),'#DIV/0!');assert.equal(value('=IF(Z100,1,2)'),'#CYCLE!');assert.equal(value('=IF(#N/A,1,2)'),'#N/A');assert.equal(result('=IF(UNSUPPORTED_FN(),1,2)').source,'unavailable');
 assert.equal(value('=IF(A1>0,IF(A1>=10,"large","small"),IF(FALSE,1/0,"none"))',{A1:'5'}),'small');assert.equal(value('=IF(A1>0,IF(A1>=10,"large","small"),IF(FALSE,1/0,"none"))',{A1:'0'}),'none');
});
test('unchosen malformed syntax still refuses rather than reporting a successful calculation',()=>{
 for(const formula of ['=IF(TRUE,1,UNSUPPORTED_FN(1,))','=IF(TRUE,1,"unclosed)','=IF(TRUE,1,(1+2)','=IF(TRUE,1,1&2)','=IF(TRUE,1,A1:)'])assert.equal(result(formula).source,'unavailable',formula);
});
test('chosen results retain types, numeric-looking strings, escaping and cross-sheet references',()=>{
 for(const literal of ['"00123"','"2"','""','"He said ""yes"""']){const actual=result('=IF(TRUE,'+literal+',0)');assert.equal(actual.resultType,'string');assert.equal(actual.numericValue,undefined);}
 assert.equal(value('=IF(TRUE,"00123",0)'),'00123');assert.equal(value('=IF(TRUE,"He said ""yes""",0)'),'He said "yes"');
 assert.equal(result('=IF(TRUE,TRUE,FALSE)').resultType,'boolean');assert.equal(value('=IF(TRUE,TRUE,FALSE)'),'TRUE');assert.equal(result('=IF(FALSE,FALSE,12.5)').numericValue,12.5);
 assert.equal(value("=IF('Other''s Sheet'!$A$1>3,'Other''s Sheet'!A2,0)"),'00123');assert.equal(result("=IF(TRUE,'Other''s Sheet'!A2,0)").resultType,'string');
 assert.equal(value('=IF(TRUE,A1,99)'),'0','existing outer formula contract converts a selected blank reference to numeric zero');
 const book=workbook('=IF(TRUE,"00123",0)');book.worksheets[0].cellFormats.Z100={numberFormat:'Currency',decimals:2};book.worksheets[0].formatCodes={Z100:'custom:00000.00'};assert.equal(displayWorkbookCell(book,0,'Z100').value,'00123');assert.equal(displayWorkbookCell(book,0,'Z100').numericValue,undefined);
});
test('existing arithmetic and aggregate reference provenance remain intact around IF',()=>{
 const book=workbook('=SUM(A1:A3)',{A1:'=IF(TRUE,"2",0)',A2:'=IF(TRUE,3,0)',A3:'=IF(TRUE,TRUE,FALSE)'});
 assert.equal(displayWorkbookCell(book,0,'A1').resultType,'string');assert.equal(displayWorkbookCell(book,0,'A1').numericValue,undefined);assert.equal(displayWorkbookCell(book,0,'Z100').value,'3');
 assert.equal(value('=SUM(IF(TRUE,"2",0),3)'),'5','existing aggregate direct-argument numeric text coercion is preserved');
 assert.equal(value('=SUM(IF(TRUE,A1,0),A2)',{A1:'2',A2:'3'},{A1:'string'}),'3','referenced numeric text remains excluded from aggregate');
 assert.equal(value('="text"/0'),'#DIV/0!','existing typed division error order is unchanged');assert.equal(value('=ROUND(IF(TRUE,2.345,1/0),2)'),'2.35');assert.equal(value('=IF(TRUE,A1,0)+1',{A1:'2'},{A1:'string'}),'3','existing explicit arithmetic coercion remains unchanged');
});
test('both branches retain syntax budgets and selected work remains bounded without stack overflow',()=>{
 const deeplyNested='('.repeat(65)+'0'+')'.repeat(65);assert.equal(result('=IF(TRUE,1,'+deeplyNested+')').source,'unavailable');assert.equal(result('=IF(TRUE,1,'+'-'.repeat(65)+'0)').source,'unavailable');
 const oversized=workbook('=1');oversized.worksheets[0].cells.Z100='=IF(TRUE,1,"'+'a'.repeat(8200)+'")';assert.equal(displayWorkbookCell(oversized,0,'Z100').source,'unavailable');
 assert.equal(value('=IF(TRUE,1,'+'0+'.repeat(3000)+'0)'),'1');assert.equal(value('=1+'.repeat(1)+'1+'.repeat(2999)+'1'),'3001');
 const ranges=Array.from({length:8},()=> 'A1:Z99').join(',');assert.equal(result('=IF(TRUE,SUM('+ranges+'),0)').source,'unavailable');assert.equal(value('=IF(TRUE,1,SUM('+ranges+'))'),'1','unselected ranges spend syntax work but do not read worksheet cells');
});
test('source caches remain authoritative, genuine edits invalidate them and evaluator memo never survives edits',()=>{
 const cached=workbook('=IF(A1>0,"new","old")',{A1:'1'});cached.worksheets[0].formulaCaches.Z100={type:'string',value:'cached original'};
 assert.deepEqual(displayWorkbookCell(cached,0,'Z100'),{value:'cached original',source:'cached',resultType:'string'});
 const changed=syncWorkbookWorksheet(cached,0,{...cached.worksheets[0].cells,A1:'-1'},cached.worksheets[0].cellFormats);assert.ok(changed.worksheets.every(sheet=>!Object.keys(sheet.formulaCaches).length));assert.equal(displayWorkbookCell(changed,0,'Z100').value,'old');assert.equal(displayWorkbookCell(changed,0,'Z100').source,'calculated');assert.equal(cached.worksheets[0].formulaCaches.Z100.value,'cached original');
 changed.worksheets[0].cells.A1='1';assert.equal(displayWorkbookCell(changed,0,'Z100').value,'new');assert.equal(Object.keys(changed.worksheets[0].formulaCaches).length,0);
});
test('typed edits, history, native and XLSX roundtrips preserve raw formulas/types/codes/source without invented caches',()=>{
 const source=readFileSync(new URL('../tests/fixtures/independent-format-cache.xlsx',import.meta.url)),before=importSheetXlsx(new Uint8Array(source));before.activeSheet=0;const sheet=before.worksheets[0];
 sheet.cells.E1='=IF(A4>1,"00123","00000")';sheet.cellTypes.E1='formula';sheet.cells.E2='=IF(A4>1,TRUE,FALSE)';sheet.cellTypes.E2='formula';sheet.cells.E3='=IF(A4>1,1/0,5)';sheet.cellTypes.E3='formula';sheet.cells.E4='=UNSUPPORTED_FN(A4)';sheet.cellTypes.E4='formula';
 const history=new SheetHistory(sheet.cells,{},sheet.cellFormats,{cellTypes:sheet.cellTypes,formulaCaches:sheet.formulaCaches,formatCodes:sheet.formatCodes});
 const changed=history.editCell('A4','0')!,published=publishSheetWorkbook(before,changed,history.formats,history.metadata!);assert.equal(displayWorkbookCell(published,0,'E1').value,'00000');assert.equal(displayWorkbookCell(published,0,'E2').value,'FALSE');assert.equal(displayWorkbookCell(published,0,'E3').value,'5');assert.equal(displayWorkbookCell(published,0,'E4').source,'unavailable');assert.ok(published.worksheets.every(item=>!Object.keys(item.formulaCaches).length));
 const doc=makeDoc('sheets','IF ledger.xlsx',true);doc.cells=published.worksheets[0].cells;doc.cellFormats=published.worksheets[0].cellFormats;doc.workbook=published;doc.xlsxSource=makeXlsxSource(new Uint8Array(source),'independent-format-cache.xlsx');
 const native=JSON.parse(JSON.stringify(doc)),xlsx=importSheetXlsx(exportSheetWorkbookXlsx(published));assert.equal(isFileDoc(native),true);assert.deepEqual(native.xlsxSource,doc.xlsxSource);
 for(const book of [native.workbook!,xlsx]){assert.equal(book.worksheets[0].cells.E1,'=IF(A4>1,"00123","00000")');assert.equal(book.worksheets[0].cellTypes.E1,'formula');assert.equal(displayWorkbookCell(book,0,'E1').resultType,'string');assert.equal(displayWorkbookCell(book,0,'E1').numericValue,undefined);assert.equal(displayWorkbookCell(book,0,'E2').resultType,'boolean');assert.deepEqual({...book.worksheets[0].formatCodes},{...published.worksheets[0].formatCodes});assert.ok(book.worksheets.every(item=>!Object.keys(item.formulaCaches).length));}
 const undone=history.undo()!,restored=publishSheetWorkbook(published,undone.cells,undone.formats,undone.metadata!);assert.equal(restored.worksheets[0].cells.A4,sheet.cells.A4);assert.equal(displayWorkbookCell(restored,0,'E1').value,'00123');const redone=history.redo()!;assert.equal(displayWorkbookCell(publishSheetWorkbook(restored,redone.cells,redone.formats,redone.metadata!),0,'E1').value,'00000');
});
test('native evaluator, legacy conversion refusal and unsupported formula retention are not widened',()=>{
 assert.equal(calculate('=IF(TRUE,"2",0)',{}),'#FORMULA?');
 const doc=makeDoc('sheets','Legacy.xlsx',true);doc.cells={A1:'00123',B1:'=IF(TRUE,A1,0)'};assert.throws(()=>workbookForDocument(doc),/ambiguous/);
 assert.equal(result('=SUMIF(A1:A2,1)').source,'unavailable');assert.equal(result('=VLOOKUP(1,A1:B2,2,FALSE)').source,'unavailable');
});
test('independent IF workbook supplies real uncached calculations and independently inspectable exports',async()=>{
 const {mkdirSync,writeFileSync}=await import('node:fs'),source=readFileSync(new URL('../tests/fixtures/independent-if-workbook.xlsx',import.meta.url)),book=importSheetXlsx(new Uint8Array(source));book.activeSheet=0;
 const initial={E1:'00123',E2:'TRUE',E3:'#DIV/0!',E4:'=UNSUPPORTED_FN(A4)',E5:'20',E6:'safe',E7:'0',E8:'2',E9:'0',E10:''};for(const [key,expected] of Object.entries(initial))assert.equal(displayWorkbookCell(book,0,key).value,expected,key);assert.equal(displayWorkbookCell(book,1,'E1').value,'approved');
 const s=book.worksheets[0],history=new SheetHistory(s.cells,{},s.cellFormats,{cellTypes:s.cellTypes,formulaCaches:s.formulaCaches,formatCodes:s.formatCodes}),cells=history.editCell('A4','0')!,edited=publishSheetWorkbook(book,cells,history.formats,history.metadata!);
 for(const [key,expected]of Object.entries({...initial,E1:'00000',E2:'FALSE',E3:'5',E5:'0'}))assert.equal(displayWorkbookCell(edited,0,key).value,expected,key);assert.equal(displayWorkbookCell(edited,1,'E1').value,'hold');assert.equal(displayWorkbookCell(edited,0,'E8').numericValue,undefined);
 const doc=makeDoc('sheets','IF ledger.xlsx',true);doc.cells=edited.worksheets[0].cells;doc.cellFormats=edited.worksheets[0].cellFormats;doc.workbook=edited;doc.xlsxSource=makeXlsxSource(new Uint8Array(source),'independent-if-workbook.xlsx');assert.equal(isFileDoc(doc),true);
 const out=new URL('../work/sheets-typed-if/',import.meta.url);mkdirSync(out,{recursive:true});writeFileSync(new URL('edited.xlsx',out),exportSheetWorkbookXlsx(edited));writeFileSync(new URL('edited.adigun.json',out),JSON.stringify(doc));
});

test('other unsupported cached formulas stay retained, then become unavailable after real invalidation',()=>{
 const saved=workbook('=UNSUPPORTED_FN(A1)',{A1:'1'});saved.worksheets[0].formulaCaches.Z100={type:'number',value:'17'};
 const sheet=saved.worksheets[0],history=new SheetHistory(sheet.cells,{},sheet.cellFormats,{cellTypes:sheet.cellTypes,formulaCaches:sheet.formulaCaches,formatCodes:sheet.formatCodes});
 const formatted=history.replaceFormats({A1:{bold:true}},history.metadata)!,published=publishSheetWorkbook(saved,formatted.cells,formatted.formats,formatted.metadata!);assert.equal(displayWorkbookCell(published,0,'Z100').source,'cached');assert.equal(displayWorkbookCell(published,0,'Z100').value,'17');
 const cells=history.editCell('A1','2')!,invalidated=publishSheetWorkbook(published,cells,history.formats,history.metadata!);assert.equal(displayWorkbookCell(invalidated,0,'Z100').source,'unavailable');assert.equal(displayWorkbookCell(invalidated,0,'Z100').value,'=UNSUPPORTED_FN(A1)');assert.ok(invalidated.worksheets.every(item=>!Object.keys(item.formulaCaches).length));
});
