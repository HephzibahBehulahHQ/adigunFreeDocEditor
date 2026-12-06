import test from 'node:test';import assert from 'node:assert/strict';
import {planRepeatFormattedSheetFill,planDirectionalFormattedSheetFill} from './sheets-fill-format.ts';import {SheetHistory} from './sheets-history.ts';
test('directional Fill copies original source styles in all four directions and clears absent overrides',()=>{
 for(const direction of ['down','up','left','right'] as const){const cells={A1:'one',B1:'two',A2:'three',B2:'four'},formats={A1:{bold:true},B2:{italic:true}},before=JSON.stringify(formats),plan=planDirectionalFormattedSheetFill(cells,formats,{anchor:'A1',focus:'B2'},direction);assert.equal(JSON.stringify(formats),before);
 if(direction==='down'){assert.equal(plan.formats.A2.bold,true);assert.equal(plan.formats.B2,undefined)}if(direction==='up'){assert.equal(plan.formats.B1.italic,true);assert.equal(plan.formats.A1,undefined)}if(direction==='right'){assert.equal(plan.formats.B1.bold,true);assert.equal(plan.formats.B2,undefined)}if(direction==='left'){assert.equal(plan.formats.A2.italic,true);assert.equal(plan.formats.A1,undefined)}
 }
});
test('drag repeats two-row style patterns and relative formulas in one mixed undo transaction',()=>{
 const h=new SheetHistory({A1:'=SUM(B1:B1)',A2:'=SUM(B2:B2)',B1:'1',B2:'2',D1:'outside'},{},{A1:{fill:'#ABCDEF'},A2:{bold:true},D1:{underline:true}}),before={cells:h.cells,formats:h.formats};const plan=planRepeatFormattedSheetFill(h.cells,h.formats,{anchor:'A1',focus:'A2'},{anchor:'A1',focus:'A6'});h.replaceState(plan.cells,plan.formats);assert.equal(h.cells.A5,'=SUM(B5:B5)');assert.equal(h.formats.A5.fill,'#ABCDEF');assert.equal(h.formats.A6.bold,true);assert.equal(h.formats.D1.underline,true);h.undo();assert.deepEqual({...h.cells},{...before.cells});assert.deepEqual(JSON.parse(JSON.stringify(h.formats)),JSON.parse(JSON.stringify(before.formats)));assert.equal(h.canUndo,false);h.redo();assert.equal(h.formats.A6.bold,true);
});
test('style-only Fill changes form real history; no-op and invalid formula references are atomic',()=>{
 const h=new SheetHistory({A1:'same',A2:'same'},{},{A1:{bold:true}});const plan=planDirectionalFormattedSheetFill(h.cells,h.formats,{anchor:'A1',focus:'A2'},'down');assert.deepEqual(plan.changed,['A2']);h.replaceState(plan.cells,plan.formats);h.undo();assert.equal(h.canRedo,true);const no=planRepeatFormattedSheetFill(h.cells,h.formats,{anchor:'A1',focus:'A2'},{anchor:'A1',focus:'A2'});assert.equal(h.replaceState(no.cells,no.formats),undefined);assert.equal(h.canRedo,true);
 assert.throws(()=>planRepeatFormattedSheetFill({A1:'=A1+B1'},h.formats,{anchor:'A1',focus:'A1'},{anchor:'A1',focus:'A2'}),/supports relative/);assert.equal(h.formats.A2,undefined);
});
