import test from 'node:test';
import assert from 'node:assert/strict';
import {PdfHistory,pdfHistoryLimits} from './pdf-history.ts';
import {encodePdfSource,decodePdfSource,type PdfSource} from './pdf-source.ts';
import {samplePdf,readPdf} from './pdf-engine.ts';
import {editPdfPage} from './pdf-page-edit.ts';
async function source(){return encodePdfSource(await samplePdf(),'Project.pdf',3)}
function variant(value:PdfSource,index:number){const bytes=decodePdfSource(value),suffix=new TextEncoder().encode('\n%history-'+index+'\n'),changed=new Uint8Array(bytes.length+suffix.length);changed.set(bytes);changed.set(suffix,bytes.length);return encodePdfSource(changed,value.sourceName,value.pageCount)}

test('PDF history restores actual binary edits with their selected page',async()=>{
 const initial=await source(),history=new PdfHistory(initial,2);
 const rotated=await editPdfPage(decodePdfSource(initial),{type:'rotate',page:2,degrees:90}),second=encodePdfSource(rotated.bytes,initial.sourceName,3);
 history.record(second,2);const inserted=await editPdfPage(rotated.bytes,{type:'insert-blank',page:2}),third=encodePdfSource(inserted.bytes,initial.sourceName,4);
 history.record(third,3);assert.equal(history.canUndo,true);assert.equal(history.canRedo,false);
 let result=history.undo()!;assert.equal(result.page,2);assert.equal((await readPdf(decodePdfSource(result.source))).getPage(1).getRotation().angle,90);assert.equal(result.source.pageCount,3);
 result=history.undo()!;assert.equal(result.page,2);assert.deepEqual(decodePdfSource(result.source),decodePdfSource(initial));assert.equal(history.canUndo,false);
 assert.equal(history.undo(),undefined);result=history.redo()!;assert.equal(result.source.data,second.data);result=history.redo()!;assert.equal(result.page,3);assert.equal((await readPdf(decodePdfSource(result.source))).getPageCount(),4);assert.equal(history.redo(),undefined);
});
test('PDF snapshots are immutable and independent from mutable caller metadata',async()=>{
 const initial=await source(),history=new PdfHistory(initial,2),state=history.state!;
 initial.sourceName='Outside.pdf';initial.pageCount=99;initial.data='corrupt';
 assert.equal(state.source.sourceName,'Project.pdf');assert.equal(state.source.pageCount,3);assert.ok(Object.isFrozen(state));assert.ok(Object.isFrozen(state.source));
 assert.throws(()=>{(state as {page:number}).page=1},TypeError);assert.throws(()=>{(state.source as PdfSource).data='mutated'},TypeError);
 assert.equal(history.page,2);assert.equal(history.source!.sourceName,'Project.pdf');
});
test('binary no-op and page selection preserve redo; real branch replaces redo',async()=>{
 const a=await source(),b=variant(a,1),c=variant(a,2),d=variant(a,3),history=new PdfHistory(a,1);
 history.record(b,2);history.record(c,3);history.undo();
 assert.equal(history.record({...b},1),undefined);assert.equal(history.canRedo,true);assert.equal(history.page,1);
 history.select(2);assert.equal(history.canRedo,true);assert.equal(history.redo()!.source.data,c.data);
 assert.equal(history.undo()!.page,2);history.record(d,1);assert.equal(history.canRedo,false);assert.equal(history.redo(),undefined);assert.equal(history.undo()!.source.data,b.data);
});
test('rejected edits and source resets leave current, undo and redo transactional',async()=>{
 const a=await source(),b=variant(a,1),single=new PdfHistory(a).retainedBytes;
 const history=new PdfHistory(a,1,{bytes:single*2+1024});history.record(b,2);history.undo();const before=history.state,bytesBefore=history.retainedBytes;
 assert.throws(()=>history.record({...b,data:'invalid'},1),/Invalid/);assert.throws(()=>history.record(b,4),/existing PDF page/);
 const huge={...a,data:encodePdfSource(new TextEncoder().encode('%PDF-1.7\n'+' '.repeat(30000)),a.sourceName,3).data};
 assert.throws(()=>history.record(huge,1),/undo payload budget/);
 assert.throws(()=>history.reset(huge,1),/history payload budget/);assert.throws(()=>history.reset(a,0),/existing/);
 assert.equal(history.state,before);assert.equal(history.retainedBytes,bytesBefore);assert.equal(history.canRedo,true);assert.equal(history.redo()!.source.data,b.data);
});
test('entry and byte limits evict oldest undo states while retaining the latest transaction',async()=>{
 const a=await source(),b=variant(a,1),c=variant(a,2),d=variant(a,3),history=new PdfHistory(a,1,{entries:2});
 history.record(b,1);history.record(c,2);history.record(d,3);assert.equal(history.undoCount,2);assert.equal(history.undo()!.source.data,c.data);assert.equal(history.undo()!.source.data,b.data);assert.equal(history.undo(),undefined);
 const pairBudget=new PdfHistory(b).retainedBytes*2,limited=new PdfHistory(a,1,{bytes:pairBudget});limited.record(b,1);limited.record(c,2);limited.record(d,3);
 assert.ok(limited.retainedBytes<=pairBudget);assert.equal(limited.undoCount,1);assert.equal(limited.undo()!.source.data,c.data);assert.equal(limited.undo(),undefined);assert.equal(limited.redo()!.source.data,d.data);
});
test('repeated binary payloads are charged once; replacement and close release history',async()=>{
 const a=await source(),history=new PdfHistory(a),base=history.retainedBytes;
 history.record({...a,sourceName:'Renamed.pdf'},2);assert.ok(history.retainedBytes<base+300);history.record(a,3);assert.ok(history.retainedBytes<base+600);
 history.reset(a,2);assert.equal(history.undoCount,0);assert.equal(history.redoCount,0);assert.equal(history.retainedBytes,base);assert.equal(history.page,2);
 history.dispose();assert.equal(history.state,undefined);assert.equal(history.source,undefined);assert.equal(history.page,undefined);assert.equal(history.retainedBytes,0);assert.equal(history.canUndo,false);assert.equal(history.canRedo,false);assert.equal(history.undo(),undefined);assert.equal(history.redo(),undefined);
 assert.throws(()=>history.record(a,1),/disposed/);assert.throws(()=>history.select(1),/disposed/);history.reset(a,1);assert.equal(history.source!.data,a.data);
});
test('history refuses invalid bounds, decoded headers, page metadata and selections',async()=>{
 const a=await source();for(const limits of [{entries:0},{entries:pdfHistoryLimits.entries+1},{entries:1.5},{bytes:0},{bytes:pdfHistoryLimits.bytes+1},{bytes:1.5}])assert.throws(()=>new PdfHistory(a,1,limits),/bounds/);
 assert.throws(()=>new PdfHistory(a,1,{bytes:1}),/payload budget/);
 for(const page of [0,4,NaN,1.5])assert.throws(()=>new PdfHistory(a,page),/existing/);
 assert.throws(()=>new PdfHistory({...a,pageCount:201}),/Invalid/);
 assert.throws(()=>new PdfHistory({...a,data:btoa('%PDF-9.9\n')}),/supported header/);
 const history=new PdfHistory(a);for(const page of [0,4,Infinity])assert.throws(()=>history.select(page),/existing/);assert.equal(history.page,1);
});
test('separate document histories retain independent cursors and page selections',async()=>{
 const a=await source(),b=variant(a,1),left=new PdfHistory(a,1),right=new PdfHistory(a,3);
 left.record(b,2);right.select(2);assert.equal(right.canUndo,false);assert.equal(right.source!.data,a.data);
 left.undo();assert.equal(left.page,1);assert.equal(right.page,2);left.dispose();assert.equal(right.source!.data,a.data);assert.equal(right.page,2);
});
