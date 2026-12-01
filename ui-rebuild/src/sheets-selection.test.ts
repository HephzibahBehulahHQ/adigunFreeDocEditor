import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseSheetRange,sheetBounds,formatSheetRange,moveSheetRange,sheetSelectionSummary,displaySheetNumber} from './sheets-selection.ts';
test('range addresses validate current-grid bounds and preserve anchors while formatting canonical rectangles',()=>{
 const r=parseSheetRange(' b3:a1 ')!;assert.deepEqual(r,{anchor:'B3',focus:'A1'});assert.deepEqual(sheetBounds(r),{left:0,right:1,top:1,bottom:3});assert.equal(formatSheetRange(r),'A1:B3');assert.equal(formatSheetRange(parseSheetRange('Z100')!),'Z100');for(const text of ['A0','A101','AA1','A01','constructor','A1:B101','A1:B2:C3',''])assert.equal(parseSheetRange(text),undefined);
});
test('keyboard moves extend/collapse ranges and clamp at worksheet boundaries',()=>{
 const r=parseSheetRange('A1')!;assert.deepEqual(moveSheetRange(r,1,1,true),{anchor:'A1',focus:'B2'});assert.deepEqual(moveSheetRange(parseSheetRange('A1:B2')!,1,0),{anchor:'C2',focus:'C2'});assert.deepEqual(moveSheetRange(r,-1,-1),r);assert.deepEqual(moveSheetRange(parseSheetRange('Z100')!,1,1),{anchor:'Z100',focus:'Z100'});
});
test('selection aggregates use actual finite numeric values and calculated formulas, excluding blanks/text/errors',()=>{
 const cells={A1:'Header',A2:'10',A3:'20',A4:'=SUM(A2:A3)',B1:'',B2:'word',B3:'=BAD()',B4:'  '},before=JSON.stringify(cells);const s=sheetSelectionSummary(parseSheetRange('A1:B4')!,cells);assert.deepEqual(s,{cells:8,count:3,total:60,average:20,errors:1,activeValue:'Header'});assert.equal(JSON.stringify(cells),before);assert.equal(displaySheetNumber(s.average),'20');
});
test('single cells, empty full-grid selections, numeric text/negative values and overflow have explicit totals',()=>{
 assert.equal(sheetSelectionSummary(parseSheetRange('A1:Z100')!,{}).cells,2600);assert.equal(sheetSelectionSummary(parseSheetRange('A1')!,{}).count,0);const s=sheetSelectionSummary(parseSheetRange('A1:A3')!,{A1:'00123',A2:'-23',A3:'0'});assert.equal(s.count,3);assert.equal(s.total,100);assert.equal(displaySheetNumber(sheetSelectionSummary(parseSheetRange('A1:A2')!,{A1:'1e308',A2:'1e308'}).total),'Overflow');
});
