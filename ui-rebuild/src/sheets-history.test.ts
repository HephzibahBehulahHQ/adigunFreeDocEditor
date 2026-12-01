import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SheetHistory} from './sheets-history.ts';
const plain=(cells:Record<string,string>)=>({...cells});
test('cell typing groups until commit and distinct cells/actions undo and redo in order',()=>{
 const h=new SheetHistory({A1:'old'});h.beginCell('A1');h.editCell('A1','o');h.editCell('A1','one');h.commit();h.beginCell('B2');h.editCell('B2','two');assert.deepEqual(plain(h.undo()!.cells),{A1:'one'});assert.deepEqual(plain(h.undo()!.cells),{A1:'old'});assert.equal(h.canUndo,false);assert.deepEqual(plain(h.redo()!.cells),{A1:'one'});assert.deepEqual(plain(h.redo()!.cells),{A1:'one',B2:'two'});assert.equal(h.canRedo,false);
});
test('new changes discard redo, while no-ops preserve it and grouping can return to its original state',()=>{
 const h=new SheetHistory({A1:'x'});h.editCell('A1','y');h.undo();assert.equal(h.editCell('A1','x'),undefined);assert.equal(h.canRedo,true);h.beginCell('B1');h.editCell('B1','z');assert.equal(h.canRedo,false);h.commit();h.beginCell('A1');h.editCell('A1','a');h.editCell('A1','x');h.undo();assert.deepEqual(plain(h.cells),{A1:'x'});
});
test('batch changes, explicit empty cells and absent cells retain CSV range semantics through history',()=>{
 const h=new SheetHistory({A1:'first',B3:''});h.replaceCells({A1:'next',C2:'line\nnext'});h.undo();assert.deepEqual(plain(h.cells),{A1:'first',B3:''});h.redo();assert.equal(Object.hasOwn(h.cells,'B3'),false);h.editCell('D4','');assert.equal(Object.hasOwn(h.cells,'D4'),true);h.undo();assert.equal(Object.hasOwn(h.cells,'D4'),false);
});
test('histories isolate documents and returned snapshots cannot mutate earlier states',()=>{
 const source={A1:'original'},a=new SheetHistory(source),b=new SheetHistory(source);source.A1='external';assert.equal(a.cells.A1,'original');assert.equal(Reflect.set(a.cells,'A1','bad'),false);const initial=a.cells;a.editCell('A1','changed');assert.equal(initial.A1,'original');assert.equal(b.cells.A1,'original');a.undo();assert.equal(a.cells.A1,'original');
});
test('history limits prune old undo work; oversized edits reject without altering cells or redo',()=>{
 const h=new SheetHistory({A1:'x'},{entries:2,units:100});h.editCell('A1','a');h.editCell('A1','b');h.editCell('A1','c');h.undo();h.undo();assert.equal(h.cells.A1,'a');assert.equal(h.canUndo,false);assert.throws(()=>h.editCell('A1','z'.repeat(101)),/payload limit/);assert.equal(h.cells.A1,'a');assert.equal(h.canRedo,true);assert.throws(()=>new SheetHistory({},{entries:101}),/bounds/);
});
test('native saves retain current values but a reopened session has fresh history',()=>{
 const h=new SheetHistory({A1:'old'});h.editCell('A1','saved\ntext');const loaded=new SheetHistory(JSON.parse(JSON.stringify(h.cells)));assert.equal(loaded.cells.A1,'saved\ntext');assert.equal(loaded.canUndo,false);assert.equal(loaded.undo(),undefined);
});
