import {pdfOvalAppearance} from './pdf-oval.ts';
import {PDFArray,PDFName,PDFString,PDFHexString} from 'pdf-lib';
import {readPdf} from './pdf-engine.ts';
import {assertPdfBytes} from './pdf-source.ts';
export const pdfAnnotationColors={Yellow:[1,.85,0],Green:[.15,.8,.25],Pink:[1,.35,.65],Blue:[.2,.55,1]} as const;
export type PdfAnnotationColor=keyof typeof pdfAnnotationColors;
export type PdfAreaTool={kind:'highlight'|'rectangle'|'oval'|'note'|'select';color:PdfAnnotationColor};
export type PdfAreaAnnotation=Omit<PdfAreaTool,'kind'>&{kind:'highlight'|'rectangle'|'oval'|'note';page:number;rect:readonly[number,number,number,number];contents?:string};
/** Standard editable vector annotations with explicit appearance streams, never flattened page pixels. */
export async function addPdfAreaAnnotation(bytes:Uint8Array,input:PdfAreaAnnotation){
 if(!Number.isInteger(input.page)||!Object.hasOwn(pdfAnnotationColors,input.color)||!['highlight','rectangle','oval','note'].includes(input.kind)||input.rect.length!==4||!input.rect.every(Number.isFinite))throw Error('Invalid PDF annotation settings.');
 if(input.kind==='note'&&(typeof input.contents!=='string'||!input.contents.trim()||input.contents.length>2000))throw Error('Enter a sticky note containing 1–2000 characters.');
 const document=await readPdf(bytes);if(input.page<1||input.page>document.getPageCount())throw Error('Select an existing PDF page.');
 const page=document.getPage(input.page-1),[left,bottom,right,top]=input.rect,box=page.getCropBox(),width=right-left,height=top-bottom;
 if(width<1||height<1||left<box.x-.01||bottom<box.y-.01||right>box.x+box.width+.01||top>box.y+box.height+.01)throw Error('Draw the annotation inside the PDF page.');
 const existing=page.node.get(PDFName.of('Annots')),annotations=existing?document.context.lookup(existing):document.context.obj([]);
 if(!(annotations instanceof PDFArray)||annotations.size()>=500)throw Error('PDF page annotations exceed the supported limit.');
 const color=pdfAnnotationColors[input.color],context=document.context,state=context.register(context.obj({Type:'ExtGState',ca:input.kind==='highlight'?.35:1,CA:1,BM:'Multiply'}));
 const oval=input.kind==='oval'?pdfOvalAppearance(width,height):undefined;
 const rgb=color.join(' '),appearance=context.flateStream(oval?`q /GS0 gs ${rgb} RG ${oval.commands} Q`:input.kind==='note'?`q /GS0 gs ${rgb} rg 0 0 ${width} ${height} re f 0.3 0.3 0.3 RG 1 w 0.5 0.5 ${width-1} ${height-1} re S 3 ${height*.65} m ${width-3} ${height*.65} l S 3 ${height*.4} m ${width-3} ${height*.4} l S Q`:input.kind==='highlight'?`q /GS0 gs ${rgb} rg 0 0 ${width} ${height} re f Q`:`q /GS0 gs ${rgb} RG 2 w 1 1 ${Math.max(0,width-2)} ${Math.max(0,height-2)} re S Q`,{Type:'XObject',Subtype:'Form',BBox:[0,0,width,height],Resources:{ExtGState:{GS0:state}}});
 const annotation=context.obj({Type:'Annot',Subtype:input.kind==='note'?'Text':input.kind==='highlight'?'Highlight':input.kind==='oval'?'Circle':'Square',Rect:[left,bottom,right,top],C:[...color],F:4,NM:PDFString.of('Adigun-'+crypto.randomUUID()),T:PDFString.of('AdigunFreeDocEditor'),Contents:input.kind==='note'?PDFHexString.fromText(input.contents!):PDFString.of(input.kind==='highlight'?'Area highlight (not text selection)':input.kind==='oval'?'Oval annotation':'Rectangle annotation'),AP:{N:context.register(appearance)},...(input.kind==='note'?{Name:'Note',Open:false}:{}),...(input.kind==='highlight'?{QuadPoints:[left,top,right,top,left,bottom,right,bottom],CA:.35}:{BS:{W:oval?.stroke??2,S:'S'}})});
 annotations.push(context.register(annotation));page.node.set(PDFName.of('Annots'),annotations);
 const output=await document.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:50});assertPdfBytes(output);await readPdf(output);return output;
}
