import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planSheetAutoSum,sheetAggregateFunctions} from './sheets-autosum.ts';
import {parseSheetRange} from './sheets-selection.ts';
import {calculate,isFileDoc,makeDoc} from './model.ts';
import {SheetHistory} from './sheets-history.ts';
import {cellsToCsv,csvToCells} from './sheets-csv.ts';
const range=(value:string)=>parseSheetRange(value)!;
test('AutoSum discovers contiguous numeric cells above, then left, without including its destination',()=>{
 const cells={A1:'Heading',A2:'1',A3:'2',A4:'=SUM(A2:A3)',B5:'10',C5:'20'};
 const p=planSheetAutoSum(cells,range('A5'));assert.equal(p.cells.A5,'=SUM(A2:A4)');assert.equal(calculate(p.cells.A5,p.cells,new Set(['A5'])),'6');assert.equal(planSheetAutoSum(cells,range('D5')).cells.D5,'=SUM(B5:C5)');
 assert.equal(planSheetAutoSum({A1:'4',B2:'6'},range('B3')).cells.B3,'=SUM(B2:B2)');
});
test('all specified aggregate choices use actual selected rows, columns and rectangular source ranges',()=>{
 const cells={B2:'2',C2:'10',B3:'4',C3:'20'};const results=['6','3','2','4','2'];sheetAggregateFunctions.forEach(([op],index)=>{const p=planSheetAutoSum(cells,range('C3:B2'),op);assert.equal(p.cells.B4,`=${op}(B2:B3)`);assert.equal(p.cells.C4,`=${op}(C2:C3)`);assert.equal(calculate(p.cells.B4,p.cells,new Set(['B4'])),results[index]);assert.deepEqual(p.range,range('B4:C4'))});assert.equal(planSheetAutoSum(cells,range('B2:C2')).cells.D2,'=SUM(B2:C2)');
});
test('AutoSum refuses occupied results, unsupported functions and grid overflow before changing any source',()=>{
 const cells={A1:'1',A2:'2',B1:'3',B2:'4',B3:'keep'},before=JSON.stringify(cells);for(const target of ['A1:B2','A99:A100','A1:Z1','B3']){assert.throws(()=>planSheetAutoSum(cells,range(target)))}assert.throws(()=>planSheetAutoSum(cells,range('A1:A2'),'BAD' as never));assert.throws(()=>planSheetAutoSum({},range('A1')));assert.throws(()=>planSheetAutoSum({A1:'text'},range('A2')));assert.equal(JSON.stringify(cells),before);
});
test('AutoSum is one batch and raw formulas survive native JSON and CSV round trips',()=>{
 const h=new SheetHistory({A1:'1',B1:'10',A2:'2',B2:'20'}),p=planSheetAutoSum(h.cells,range('A1:B2'),'AVERAGE');h.replaceCells(p.cells);assert.equal(h.cells.B3,'=AVERAGE(B1:B2)');h.undo();assert.equal(Object.hasOwn(h.cells,'A3'),false);assert.equal(Object.hasOwn(h.cells,'B3'),false);h.redo();const doc={...makeDoc('sheets','Totals.adigun.json',true),cells:h.cells},reopened=JSON.parse(JSON.stringify(doc));assert.equal(isFileDoc(reopened),true);assert.equal(reopened.cells.A3,'=AVERAGE(A1:A2)');assert.equal(csvToCells(cellsToCsv(reopened.cells)).B3,'=AVERAGE(B1:B2)');
});
