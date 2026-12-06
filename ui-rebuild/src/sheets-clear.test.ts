import test from 'node:test';
import assert from 'node:assert/strict';
import {planSheetClear} from './sheets-clear.ts';
import {SheetHistory} from './sheets-history.ts';
test('Clear Formats preserves raw formulas and unselected values/direct styles',()=>{
 const cells={A1:'=SUM(B1:B2)',B1:'2',C1:'keep'},formats={A1:{bold:true},B1:{italic:true},C1:{fill:'#ABCDEF'}};
 const plan=planSheetClear(cells,formats,{anchor:'B1',focus:'A1'},'formats');assert.equal(plan.cells,cells);assert.deepEqual(Object.keys(plan.formats),['C1']);assert.equal(formats.A1.bold,true);assert.equal(cells.A1,'=SUM(B1:B2)');
});
test('Clear All is one mixed history transaction with formula/style/absent restoration',()=>{
 const h=new SheetHistory({A1:'=SUM(B1:B2)',B1:'2',D1:'outside'},{},{A1:{numberFormat:'Currency'},B2:{underline:true},D1:{bold:true}});
 const beforeCells=h.cells,beforeFormats=h.formats;const plan=planSheetClear(h.cells,h.formats,{anchor:'A1',focus:'B2'},'all');h.replaceState(plan.cells,plan.formats);assert.equal(h.cells.A1,'');assert.equal(h.formats.A1,undefined);assert.equal(h.cells.D1,'outside');assert.equal(h.formats.D1.bold,true);
 h.undo();assert.deepEqual({...h.cells},{...beforeCells});assert.deepEqual(JSON.parse(JSON.stringify(h.formats)),JSON.parse(JSON.stringify(beforeFormats)));assert.equal(Object.hasOwn(h.cells,'B2'),false);assert.equal(h.canUndo,false);h.redo();assert.equal(h.cells.A1,'');assert.equal(h.formats.B2,undefined);
});
test('Clear no-op preserves redo and malformed/over-budget transactions preserve both state dimensions',()=>{
 const h=new SheetHistory({A1:'x'},{units:30},{A1:{bold:true}});h.replaceState({A1:''},{});h.undo();assert.equal(h.canRedo,true);const no=planSheetClear(h.cells,h.formats,{anchor:'Z100',focus:'Z100'},'all');assert.equal(h.replaceState(no.cells,no.formats),undefined);assert.equal(h.canRedo,true);const cells=h.cells,formats=h.formats;
 assert.throws(()=>planSheetClear(h.cells,h.formats,{anchor:'AA1',focus:'A1'},'all'),/A1–Z100/);assert.throws(()=>h.replaceState({A1:'x'.repeat(31)},{}),/payload limit/);assert.equal(h.cells,cells);assert.equal(h.formats,formats);assert.equal(h.canRedo,true);
});
