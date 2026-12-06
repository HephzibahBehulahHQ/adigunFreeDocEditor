import test from 'node:test';import assert from 'node:assert/strict';import {PDFArray,PDFDict,PDFName,PDFRef,PDFHexString,PDFRawStream,decodePDFRawStream} from 'pdf-lib';
import {samplePdf,readPdf} from './pdf-engine.ts';import {addPdfAreaAnnotation} from './pdf-area-annotation.ts';import {editPdfStickyNote} from './pdf-note-edit.ts';
async function fixture(){const bytes=await addPdfAreaAnnotation(await samplePdf(),{page:1,kind:'note',color:'Yellow',rect:[50,50,70,70],contents:'Original note'}),pdf=await readPdf(bytes),annotations=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray),ref=annotations.get(0) as PDFRef;return{bytes,id:ref.objectNumber+'R'+(ref.generationNumber||'')}}
test('editing a selected standard Text annotation changes Unicode text and preserves its geometry/appearance',async()=>{
 const {bytes,id}=await fixture(),original=new Uint8Array(bytes),pdf=await readPdf(await editPdfStickyNote(bytes,{page:1,id,contents:'Updated — Prüfung ✓'})),note=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict);
 assert.equal(note.lookup(PDFName.of('Contents'),PDFHexString).decodeText(),'Updated — Prüfung ✓');assert.deepEqual(note.lookup(PDFName.of('Rect'),PDFArray).asArray().map(value=>Number(value.toString())),[50,50,70,70]);assert.ok(note.get(PDFName.of('AP')));assert.deepEqual(bytes,original);
 const removed=await readPdf(await editPdfStickyNote(bytes,{page:1,id,remove:true}));assert.equal(removed.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).size(),0);assert.equal(removed.getPageCount(),3);
});
test('selection, contents and annotation subtype are checked before modification',async()=>{
 const {bytes,id}=await fixture();for(const edit of [{page:2,id,contents:'Wrong page'},{page:1,id:'1R',remove:true},{page:1,id:'../../1',remove:true},{page:1,id,contents:''},{page:1,id,contents:'x'.repeat(2001)}])await assert.rejects(editPdfStickyNote(bytes,edit));
 const area=await addPdfAreaAnnotation(await samplePdf(),{page:1,kind:'highlight',color:'Yellow',rect:[50,50,100,100]}),pdf=await readPdf(area),ref=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).get(0) as PDFRef;await assert.rejects(editPdfStickyNote(area,{page:1,id:ref.objectNumber+'R',contents:'Not a note'}),/not a sticky note/);
});

test('oversized page annotation arrays are refused before selecting an edit',async()=>{
 const {bytes,id}=await fixture(),pdf=await readPdf(bytes),annotations=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray),ref=annotations.get(0);while(annotations.size()<501)annotations.push(ref);await assert.rejects(editPdfStickyNote(await pdf.save(),{page:1,id,contents:'Refused'}),/supported limit/);
});
test('plain-text edits remove stale standard rich text while binary undo preserves both original fields',async()=>{
 const {PdfHistory}=await import('./pdf-history.ts'),{encodePdfSource,decodePdfSource}=await import('./pdf-source.ts');
 const {bytes,id}=await fixture(),pdf=await readPdf(bytes),note=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict),rich='<body xmlns="http://www.w3.org/1999/xhtml"><p>Old rich comment</p></body>';
 note.set(PDFName.of('RC'),PDFHexString.fromText(rich));const original=await pdf.save(),snapshot=new Uint8Array(original),history=new PdfHistory(encodePdfSource(original,'Rich-note.pdf',3));
 const equalPlain=await readPdf(await editPdfStickyNote(original,{page:1,id,contents:'Original note'}));assert.equal(equalPlain.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict).get(PDFName.of('RC')),undefined);
 const edited=await editPdfStickyNote(original,{page:1,id,contents:'New plain comment — geprüft ✓'});history.record(encodePdfSource(edited,'Rich-note.pdf',3),1);
 const changed=await readPdf(edited),changedNote=changed.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict);
 assert.equal(changedNote.lookup(PDFName.of('Contents'),PDFHexString).decodeText(),'New plain comment — geprüft ✓');assert.equal(changedNote.get(PDFName.of('RC')),undefined);
 function content(document:import('pdf-lib').PDFDocument,page:number){const value=document.getPage(page).node.get(PDFName.of('Contents'));if(!value)return[];const object=document.context.lookup(value),streams=object instanceof PDFArray?object.asArray().map(ref=>document.context.lookup(ref,PDFRawStream)):[document.context.lookup(value,PDFRawStream)];return streams.map(stream=>decodePDFRawStream(stream).decode())}
 for(let page=0;page<3;page++)assert.deepEqual(content(changed,page),content(pdf,page));
 const undo=await readPdf(decodePdfSource(history.undo()!.source)),undoNote=undo.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict);assert.equal(undoNote.lookup(PDFName.of('RC'),PDFHexString).decodeText(),rich);assert.equal(undoNote.lookup(PDFName.of('Contents'),PDFHexString).decodeText(),'Original note');
 const redo=await readPdf(decodePdfSource(history.redo()!.source));assert.equal(redo.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict).get(PDFName.of('RC')),undefined);assert.deepEqual(original,snapshot);
});

test('an unchanged plain note edit is an exact byte no-op and retains pending redo history',async()=>{
 const {PdfHistory}=await import('./pdf-history.ts'),{encodePdfSource}=await import('./pdf-source.ts');const {bytes,id}=await fixture(),history=new PdfHistory(encodePdfSource(bytes,'Note.pdf',3));const changed=await editPdfStickyNote(bytes,{page:1,id,contents:'Changed'});history.record(encodePdfSource(changed,'Note.pdf',3));history.undo();assert.equal(history.canRedo,true);const unchanged=await editPdfStickyNote(bytes,{page:1,id,contents:'Original note'});assert.deepEqual(unchanged,bytes);assert.equal(history.record(encodePdfSource(unchanged,'Note.pdf',3)),undefined);assert.equal(history.canRedo,true);assert.equal(history.undoCount,0);assert.equal(history.redoCount,1);
});

test('removing a standard note also unlinks only its associated popup annotations',async()=>{
 const {bytes,id}=await fixture(),pdf=await readPdf(bytes),annotations=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray),noteRef=annotations.get(0);const popup=pdf.context.obj({Type:'Annot',Subtype:'Popup',Rect:[50,50,100,100],Parent:noteRef}),popupRef=pdf.context.register(popup);annotations.push(popupRef);annotations.lookup(0,PDFDict).set(PDFName.of('Popup'),popupRef);const unrelated=pdf.context.register(pdf.context.obj({Type:'Annot',Subtype:'Popup',Rect:[1,1,2,2]}));annotations.push(unrelated);const input=await pdf.save(),copy=new Uint8Array(input),changed=await readPdf(await editPdfStickyNote(input,{page:1,id,remove:true})),remaining=changed.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray);assert.equal(remaining.size(),1);assert.equal(remaining.get(0).toString(),unrelated.toString());assert.deepEqual(input,copy);
});
