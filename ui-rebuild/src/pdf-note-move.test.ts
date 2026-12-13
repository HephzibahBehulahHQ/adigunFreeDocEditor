import test from 'node:test';import assert from 'node:assert/strict';
import {PDFArray,PDFDict,PDFHexString,PDFName,PDFNumber,PDFRawStream,PDFRef,decodePDFRawStream} from 'pdf-lib';
import {samplePdf,readPdf} from './pdf-engine.ts';import {addPdfAreaAnnotation} from './pdf-area-annotation.ts';import {movePdfStickyNote} from './pdf-note-move.ts';import {PdfHistory} from './pdf-history.ts';import {encodePdfSource} from './pdf-source.ts';
async function fixture(){const pdf=await readPdf(await addPdfAreaAnnotation(await samplePdf(),{page:1,kind:'note',color:'Yellow',rect:[50,60,70,80],contents:'Original — Prüfung ✓'})),annots=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray),ref=annots.get(0) as PDFRef,note=annots.lookup(0,PDFDict);note.set(PDFName.of('RC'),PDFHexString.fromText('<body>Rich original</body>'));note.set(PDFName.of('F'),PDFNumber.of(4|8|16|512));const popup=pdf.context.register(pdf.context.obj({Type:'Annot',Subtype:'Popup',Rect:[100,100,300,200],Parent:ref}));note.set(PDFName.of('Popup'),popup);annots.push(popup);return{bytes:await pdf.save(),id:ref.objectNumber+'R'+(ref.generationNumber||'')}}
function note(pdf:Awaited<ReturnType<typeof readPdf>>){return pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict)}
function pageStreams(pdf:Awaited<ReturnType<typeof readPdf>>,index:number){const value=pdf.getPage(index).node.get(PDFName.of('Contents')),obj=pdf.context.lookup(value);return (obj instanceof PDFArray?obj.asArray():[obj]).map(value=>decodePDFRawStream(pdf.context.lookup(value,PDFRawStream)).decode())}
test('moving one note changes only its rectangle, preserves size, rich text, flags, AP, popup and original page streams',async()=>{
 const {bytes,id}=await fixture(),copy=new Uint8Array(bytes),before=await readPdf(bytes),after=await readPdf(await movePdfStickyNote(bytes,{page:1,id,x:130,y:160})),a=note(before),b=note(after);
 assert.deepEqual(b.lookup(PDFName.of('Rect'),PDFArray).asArray().map(value=>Number(value.toString())),[130,160,150,180]);
 for(const [key,value] of a.entries())if(key.toString()!=='/Rect')assert.equal(b.get(key)?.toString(),value.toString(),key.toString());
 assert.equal(a.entries().length,b.entries().length);const aAP=a.lookup(PDFName.of('AP'),PDFDict).lookup(PDFName.of('N'),PDFRawStream),bAP=b.lookup(PDFName.of('AP'),PDFDict).lookup(PDFName.of('N'),PDFRawStream);assert.deepEqual(decodePDFRawStream(aAP).decode(),decodePDFRawStream(bAP).decode());
 const annotations=after.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray);assert.equal(annotations.size(),2);assert.equal(annotations.lookup(1,PDFDict).toString(),before.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(1,PDFDict).toString());
 for(let page=0;page<3;page++)assert.deepEqual(pageStreams(after,page),pageStreams(before,page));assert.deepEqual(bytes,copy);
});
test('exact no-op position preserves binary bytes and pending redo history',async()=>{
 const {bytes,id}=await fixture(),history=new PdfHistory(encodePdfSource(bytes,'Note.pdf',3));const moved=await movePdfStickyNote(bytes,{page:1,id,x:100,y:100});history.record(encodePdfSource(moved,'Note.pdf',3));history.undo();const noOp=await movePdfStickyNote(bytes,{page:1,id,x:50,y:60});assert.deepEqual(noOp,bytes);assert.equal(history.record(encodePdfSource(noOp,'Note.pdf',3)),undefined);assert.equal(history.canRedo,true);assert.equal(history.undoCount,0);
});
test('rejects invalid selection, destination, hidden/locked notes, nonText and direct annotations without mutation',async()=>{
 const {bytes,id}=await fixture(),copy=new Uint8Array(bytes);for(const edit of [{page:0,id,x:1,y:1},{page:2,id,x:1,y:1},{page:1,id:'../1',x:1,y:1},{page:1,id,x:NaN,y:1},{page:1,id,x:-1,y:1},{page:1,id,x:99999,y:1}])await assert.rejects(movePdfStickyNote(bytes,edit));
 for(const flags of [1,2,32,64,128,-1,1.5]){const pdf=await readPdf(bytes);note(pdf).set(PDFName.of('F'),PDFNumber.of(flags));await assert.rejects(movePdfStickyNote(await pdf.save(),{page:1,id,x:100,y:100}))}
 for(const subtype of ['Square','Highlight']){const pdf=await readPdf(bytes);note(pdf).set(PDFName.of('Subtype'),PDFName.of(subtype));await assert.rejects(movePdfStickyNote(await pdf.save(),{page:1,id,x:100,y:100}))}
 const direct=await readPdf(bytes),array=direct.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray);array.set(0,note(direct));await assert.rejects(movePdfStickyNote(await direct.save(),{page:1,id,x:100,y:100}));assert.deepEqual(bytes,copy);
});
test('CropBox and existing rectangle are validated, including nonzero origins and oversized annotation lists',async()=>{
 const {bytes,id}=await fixture();for(const rect of [[10,60,30,80],[50,60,50,80],[50,60,70],[50,60,1000,80]]){const pdf=await readPdf(bytes);pdf.getPage(0).setCropBox(40,40,300,300);note(pdf).set(PDFName.of('Rect'),pdf.context.obj(rect));await assert.rejects(movePdfStickyNote(await pdf.save(),{page:1,id,x:100,y:100}))}
 const pdf=await readPdf(bytes);pdf.getPage(0).setCropBox(40,40,300,300);const cropped=await pdf.save();await assert.rejects(movePdfStickyNote(cropped,{page:1,id,x:39,y:100}));const output=await readPdf(await movePdfStickyNote(cropped,{page:1,id,x:320,y:320}));assert.deepEqual(note(output).lookup(PDFName.of('Rect'),PDFArray).asArray().map(value=>Number(value.toString())),[320,320,340,340]);
 const array=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray);while(array.size()<501)array.push(array.get(0));await assert.rejects(movePdfStickyNote(await pdf.save(),{page:1,id,x:100,y:100}));
});
