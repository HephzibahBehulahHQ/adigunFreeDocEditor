import test from 'node:test';
import assert from 'node:assert/strict';
import {samplePdf,readPdf} from './pdf-engine.ts';
import {editPdfPage} from './pdf-page-edit.ts';
test('PDF page operations change actual binary pages and preserve source bytes',async()=>{
 const source=await samplePdf(),copy=new Uint8Array(source);
 const rotated=await editPdfPage(source,{type:'rotate',page:2,degrees:90});
 const parsed=await readPdf(rotated.bytes);assert.equal(parsed.getPage(1).getRotation().angle,90);assert.equal(parsed.getPage(0).getRotation().angle,0);
 const inserted=await editPdfPage(rotated.bytes,{type:'insert-blank',page:2});assert.equal(inserted.pageCount,4);assert.equal(inserted.page,3);
 const insertedDoc=await readPdf(inserted.bytes);assert.deepEqual(insertedDoc.getPage(2).getSize(),parsed.getPage(1).getSize());
 const deleted=await editPdfPage(inserted.bytes,{type:'delete',page:2});assert.equal(deleted.pageCount,3);assert.equal((await readPdf(deleted.bytes)).getPage(1).getRotation().angle,0);
 assert.deepEqual(source,copy);
});
test('PDF binary page edits refuse invalid ranges and deleting final page',async()=>{
 const bytes=await samplePdf(true);await assert.rejects(editPdfPage(bytes,{type:'delete',page:1}),/at least one/);
 await assert.rejects(editPdfPage(bytes,{type:'insert-blank',page:0}),/within/);
 await assert.rejects(editPdfPage(bytes,{type:'rotate',page:2,degrees:90}),/within/);
 await assert.rejects(editPdfPage(bytes,{type:'rotate',page:1,degrees:45 as 90}),/90, 180/);
});
test('PDF page insertion respects maximum pages and rotated page dimensions',async()=>{
 const {PDFDocument,degrees}=await import('pdf-lib');const document=await PDFDocument.create();
 for(let index=0;index<200;index++)document.addPage([200,300]);
 const full=await document.save();await assert.rejects(editPdfPage(full,{type:'insert-blank',page:200}),/maximum 200/);
 const source=await PDFDocument.create(),page=source.addPage([320,180]);page.setRotation(degrees(270));
 const inserted=await editPdfPage(await source.save(),{type:'insert-blank',page:1});
 const parsed=await readPdf(inserted.bytes);assert.equal(parsed.getPage(0).getRotation().angle,270);assert.deepEqual(parsed.getPage(1).getSize(),{width:320,height:180});assert.equal(parsed.getPage(1).getRotation().angle,0);
 const deleted=await editPdfPage(full,{type:'delete',page:200});assert.equal(deleted.pageCount,199);assert.equal(deleted.page,199);
});
test('PDF page editor refuses invalid binary input before mutation',async()=>{
 await assert.rejects(editPdfPage(new TextEncoder().encode('not a PDF'),{type:'rotate',page:1,degrees:90}),/supported header/);
 const bytes=new Uint8Array(8*1024*1024+1);bytes.set(new TextEncoder().encode('%PDF-1.7'));
 await assert.rejects(editPdfPage(bytes,{type:'insert-blank',page:1}),/supported header/);
});
