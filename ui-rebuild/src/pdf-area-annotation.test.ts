import test from 'node:test';import assert from 'node:assert/strict';
import {PDFName,PDFArray,PDFDict} from 'pdf-lib';
import {samplePdf,readPdf} from './pdf-engine.ts';import {addPdfAreaAnnotation} from './pdf-area-annotation.ts';
test('area highlights and rectangles persist as standard annotations with independent vector appearances',async()=>{
 const initial=await samplePdf(),copy=new Uint8Array(initial);let bytes=await addPdfAreaAnnotation(initial,{page:1,kind:'highlight',color:'Yellow',rect:[50,600,250,630]});bytes=await addPdfAreaAnnotation(bytes,{page:1,kind:'rectangle',color:'Blue',rect:[40,500,300,550]});
 const pdf=await readPdf(bytes),annotations=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray);assert.equal(annotations.size(),2);
 for(const [index,type]of ['Highlight','Square'].entries()){const annotation=annotations.lookup(index,PDFDict);assert.equal(annotation.get(PDFName.of('Subtype'))?.toString(),'/'+type);assert.ok(annotation.get(PDFName.of('AP')));assert.equal(annotation.lookup(PDFName.of('Rect'),PDFArray).size(),4)}
 assert.equal(annotations.lookup(0,PDFDict).lookup(PDFName.of('QuadPoints'),PDFArray).size(),8);assert.deepEqual(initial,copy);assert.equal(pdf.getPageCount(),3);
});
test('annotation bounds, selection and colors fail before binary output',async()=>{
 const bytes=await samplePdf();for(const patch of [{page:0},{page:4},{rect:[-1,0,20,20]},{rect:[0,0,.1,1]},{rect:[0,0,1000,1000]},{color:'bad'}])await assert.rejects(addPdfAreaAnnotation(bytes,{page:1,kind:'highlight',color:'Yellow',rect:[50,50,100,100],...patch} as never));
});
test('all offered highlight colors are encoded in standard annotation color arrays',async()=>{
 const {pdfAnnotationColors}=await import('./pdf-area-annotation.ts'),initial=await samplePdf();
 for(const color of Object.keys(pdfAnnotationColors) as (keyof typeof pdfAnnotationColors)[]){const bytes=await addPdfAreaAnnotation(initial,{page:1,kind:'highlight',color,rect:[50,50,150,80]}),pdf=await readPdf(bytes),annotation=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict);assert.deepEqual(annotation.lookup(PDFName.of('C'),PDFArray).asArray().map(value=>Number(value.toString())),[...pdfAnnotationColors[color]])}
});
test('sticky note text persists as Unicode standard PDF Text annotation with an appearance',async()=>{
 const initial=await samplePdf(),contents='Check PE continuity — Prüfbericht ✓',bytes=await addPdfAreaAnnotation(initial,{page:1,kind:'note',color:'Yellow',rect:[50,50,70,70],contents}),pdf=await readPdf(bytes),annotation=pdf.getPage(0).node.lookup(PDFName.of('Annots'),PDFArray).lookup(0,PDFDict);
 assert.equal(annotation.get(PDFName.of('Subtype'))?.toString(),'/Text');assert.equal(annotation.get(PDFName.of('Name'))?.toString(),'/Note');assert.equal((annotation.get(PDFName.of('Contents')) as import('pdf-lib').PDFHexString).decodeText(),contents);assert.ok(annotation.get(PDFName.of('AP')));
 for(const invalid of ['', ' ', 'x'.repeat(2001)])await assert.rejects(addPdfAreaAnnotation(initial,{page:1,kind:'note',color:'Yellow',rect:[50,50,70,70],contents:invalid}),/1–2000/);
});
