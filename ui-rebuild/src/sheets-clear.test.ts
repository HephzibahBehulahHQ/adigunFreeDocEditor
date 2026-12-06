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
test('Typed Clear Formats removes retained codes even without direct styles, preserves raw types, and undoes atomically',()=>{
 const h=new SheetHistory({A1:'00123',B1:'45293',C1:'=SUM(B1:B1)'},{},{},{cellTypes:{A1:'string',B1:'number',C1:'formula'},formatCodes:{A1:'builtin:49',B1:'custom:yyyy-mm-dd'},formulaCaches:{C1:{type:'number',value:'45293'}}});
 const before=h.metadata;const plan=planSheetClear(h.cells,h.formats,{anchor:'B1',focus:'A1'},'formats',h.metadata);h.replaceState(plan.cells,plan.formats,plan.metadata);
 assert.equal(h.cells.A1,'00123');assert.equal(h.metadata?.cellTypes.A1,'string');assert.equal(h.metadata?.cellTypes.B1,'number');assert.equal(h.metadata?.formatCodes,undefined);assert.deepEqual({...h.metadata?.formulaCaches},{});assert.equal(before?.formatCodes?.B1,'custom:yyyy-mm-dd');
 h.undo();assert.deepEqual(h.metadata,before);assert.equal(h.canUndo,false);h.redo();assert.equal(h.metadata?.formatCodes,undefined);
});
test('Typed Clear All preserves outside metadata, resets formula/boolean/error to blank strings, and restores in one undo',()=>{
 const h=new SheetHistory({A1:'00123',A2:'=1+2',A3:'TRUE',A4:'#DIV/0!',B1:'0009'},{},{A1:{bold:true},B1:{italic:true}},{cellTypes:{A1:'string',A2:'formula',A3:'boolean',A4:'error',B1:'string'},formatCodes:{A1:'builtin:49',B1:'custom:@'},formulaCaches:{A2:{type:'number',value:'3'}}});
 const before={cells:h.cells,formats:h.formats,metadata:h.metadata};const plan=planSheetClear(h.cells,h.formats,{anchor:'A4',focus:'A1'},'all',h.metadata);h.replaceState(plan.cells,plan.formats,plan.metadata);
 for(const key of ['A1','A2','A3','A4']){assert.equal(h.cells[key],'');assert.equal(h.metadata?.cellTypes[key],'string');assert.equal(h.formats[key],undefined)}
 assert.equal(h.cells.B1,'0009');assert.equal(h.metadata?.cellTypes.B1,'string');assert.equal(h.metadata?.formatCodes?.B1,'custom:@');assert.equal(h.formats.B1.italic,true);
 h.undo();assert.deepEqual(h.cells,before.cells);assert.deepEqual(h.formats,before.formats);assert.deepEqual(h.metadata,before.metadata);assert.equal(h.canUndo,false);h.redo();assert.equal(h.cells.A2,'');
});
test('Typed clear no-op preserves cached values and redo; rejected mixed transaction is atomic',()=>{
 const metadata={cellTypes:{A1:'formula' as const},formulaCaches:{A1:{type:'number' as const,value:'3'}}};const h=new SheetHistory({A1:'=1+2'},{units:700},{},metadata);
 h.editCell('A1','=2+2');h.undo();const before=h.metadata;const plan=planSheetClear(h.cells,h.formats,{anchor:'Z100',focus:'Z100'},'all',h.metadata);assert.equal(plan.metadata,before);assert.equal(h.replaceState(plan.cells,plan.formats,plan.metadata),undefined);assert.equal(h.canRedo,true);assert.equal(h.metadata?.formulaCaches.A1.value,'3');
 assert.throws(()=>h.replaceState({A1:'x'.repeat(701)},{},{cellTypes:{A1:'string'},formulaCaches:{}}),/payload limit/);assert.equal(h.metadata,before);assert.equal(h.cells.A1,'=1+2');assert.equal(h.canRedo,true);
});
