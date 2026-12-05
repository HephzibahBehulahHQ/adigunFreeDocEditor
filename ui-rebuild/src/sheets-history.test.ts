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
test('cell and formatting transactions share chronology while preserving raw formulas',()=>{
 const h=new SheetHistory({A1:'=SUM(B1:B2)',B1:'2',B2:'3'},{},{A1:{bold:true}});
 h.beginCell('B1');h.editCell('B1','4');h.editCell('B1','40');
 const formatted=h.replaceFormats({A1:{bold:true,numberFormat:'Currency'},B1:{color:'#aabbcc'}})!;
 assert.equal(formatted.cell,'A1');assert.equal(formatted.cells.B1,'40');assert.equal(formatted.formats.B1.color,'#AABBCC');assert.equal(formatted.cells.A1,'=SUM(B1:B2)');
 h.beginCell('B1');h.editCell('B1','400');assert.equal(h.undo()!.cells.B1,'40');assert.equal(h.formats.A1.numberFormat,'Currency');
 const undoFormat=h.undo()!;assert.equal(undoFormat.cell,'A1');assert.deepEqual({...undoFormat.formats.A1},{bold:true});assert.equal(undoFormat.formats.B1,undefined);assert.equal(undoFormat.cells.B1,'40');
 h.undo();assert.equal(h.cells.B1,'2');assert.equal(h.canUndo,false);
 h.redo();h.redo();h.redo();assert.equal(h.cells.B1,'400');assert.equal(h.formats.A1.numberFormat,'Currency');
 const before=h.formats;h.replaceCells({...h.cells,B2:'9'});assert.equal(h.formats,before);h.undo();assert.equal(h.cells.B2,'3');assert.equal(h.formats,before);
});
test('format constructor and returned snapshots are deeply immutable and independent',()=>{
 const source={A1:{bold:true,color:'#123456'}},h=new SheetHistory({A1:'old'},{},source);source.A1.bold=false;source.A1.color='#ffffff';assert.equal(h.formats.A1.bold,true);assert.equal(h.formats.A1.color,'#123456');assert.equal(Object.isFrozen(h.formats),true);assert.equal(Object.isFrozen(h.formats.A1),true);assert.equal(Reflect.set(h.formats.A1,'bold',false),false);assert.equal(Reflect.set(h.formats,'B1',{}),false);
 const initial=h.formats;const result=h.replaceFormats({A1:{italic:true}})!;assert.equal(result.cells,h.cells);assert.equal(initial.A1.bold,true);assert.equal(Reflect.set(result.formats.A1,'italic',false),false);const undone=h.undo()!;assert.equal(undone.formats.A1.bold,true);assert.equal(Reflect.set(undone.formats.A1,'color','#ffffff'),false);
});
test('format no-ops preserve redo and original value removals undo correctly',()=>{
 const h=new SheetHistory({A1:'x'},{},{A1:{italic:true}});h.replaceFormats({A1:{bold:true},B2:{align:'right'}});h.undo();assert.equal(h.canRedo,true);const old=h.formats;assert.equal(h.replaceFormats({A1:{italic:true}}),undefined);assert.equal(h.formats,old);assert.equal(h.canRedo,true);h.redo();h.replaceFormats({});assert.equal(Object.keys(h.formats).length,0);h.undo();assert.equal(h.formats.B2.align,'right');h.redo();assert.equal(Object.keys(h.formats).length,0);assert.equal(h.cells.A1,'x');
});
test('invalid or oversized formatting rejects atomically without losing redo or typing group',()=>{
 const h=new SheetHistory({A1:'a'},{units:90});h.beginCell('A1');h.editCell('A1','b');const cells=h.cells,formats=h.formats;
 assert.throws(()=>h.replaceFormats({A1:{bold:true,italic:true,underline:true,color:'#123456',fill:'#654321',fontFamily:'Times New Roman',fontSize:24,align:'right',numberFormat:'Currency',decimals:4}}),/payload limit/);assert.equal(h.cells,cells);assert.equal(h.formats,formats);h.editCell('A1','c');h.undo();assert.equal(h.cells.A1,'a');assert.equal(h.canUndo,false);assert.equal(h.canRedo,true);
 assert.throws(()=>h.replaceFormats({AA1:{bold:true}}),/A1–Z100/);assert.equal(h.cells.A1,'a');assert.equal(h.canRedo,true);h.redo();assert.equal(h.cells.A1,'c');
});
test('metadata contributes to entry count and cumulative payload pruning',()=>{
 const h=new SheetHistory({},{entries:2,units:45});h.replaceFormats({A1:{bold:true}});h.replaceFormats({A1:{bold:true},B1:{italic:true}});h.replaceFormats({A1:{bold:true},B1:{italic:true},C1:{underline:true}});h.undo();h.undo();assert.equal(h.formats.A1.bold,true);assert.equal(h.canUndo,false);assert.equal(h.canRedo,true);
});
test('save commits preserve mixed history; native reopening starts a separate history',()=>{
 const h=new SheetHistory({A1:'old'});h.beginCell('A1');h.editCell('A1','new');h.replaceFormats({A1:{fontFamily:'Arial',fontSize:14,fill:'#fff000'}});h.commit();assert.equal(h.canUndo,true);
 const native=JSON.parse(JSON.stringify({cells:h.cells,formats:h.formats})),reopened=new SheetHistory(native.cells,{},native.formats);assert.equal(reopened.cells.A1,'new');assert.equal(reopened.formats.A1.fontFamily,'Arial');assert.equal(reopened.canUndo,false);assert.equal(reopened.undo(),undefined);h.undo();assert.equal(h.formats.A1,undefined);assert.equal(h.cells.A1,'new');h.undo();assert.equal(h.cells.A1,'old');
});
