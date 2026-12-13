import {PDFArray,PDFName,PDFString} from 'pdf-lib';
import {readPdf} from './pdf-engine.ts';import {assertPdfBytes} from './pdf-source.ts';import {pdfAnnotationColors,type PdfAnnotationColor} from './pdf-area-annotation.ts';
export type PdfTextRect=readonly[number,number,number,number];
export type PdfTextMarkupCommand={kind:'highlight'|'underline'|'strikeout'|'squiggly';color:PdfAnnotationColor};
export type PdfTextMarkup=PdfTextMarkupCommand&{page:number;rects:readonly PdfTextRect[]};
export async function addPdfTextMarkup(bytes:Uint8Array,input:PdfTextMarkup){
 if(!Number.isInteger(input.page)||!['highlight','underline','strikeout','squiggly'].includes(input.kind)||!Object.hasOwn(pdfAnnotationColors,input.color)||!Array.isArray(input.rects)||!input.rects.length||input.rects.length>100)throw Error('Select 1–100 PDF text regions.');
 const pdf=await readPdf(bytes);if(input.page<1||input.page>pdf.getPageCount())throw Error('Select an existing PDF page.');
 const page=pdf.getPage(input.page-1),box=page.getCropBox();
 for(const rect of input.rects)if(!Array.isArray(rect)||rect.length!==4||!rect.every(Number.isFinite)||rect[2]-rect[0]<.01||rect[3]-rect[1]<.01||rect[0]<box.x-.01||rect[1]<box.y-.01||rect[2]>box.x+box.width+.01||rect[3]>box.y+box.height+.01)throw Error('Selected text regions must remain inside the PDF page.');
 const left=Math.min(...input.rects.map(rect=>rect[0])),bottom=Math.min(...input.rects.map(rect=>rect[1])),right=Math.max(...input.rects.map(rect=>rect[2])),top=Math.max(...input.rects.map(rect=>rect[3])),width=right-left,height=top-bottom;
 const existing=page.node.get(PDFName.of('Annots')),annotations=existing?pdf.context.lookup(existing):pdf.context.obj([]);if(!(annotations instanceof PDFArray)||annotations.size()>=500)throw Error('PDF page annotations exceed the supported limit.');
 const color=pdfAnnotationColors[input.color],context=pdf.context,state=context.register(context.obj({Type:'ExtGState',ca:input.kind==='highlight'?.35:1,CA:1,BM:'Multiply'})),rgb=color.join(' ');
 const commands=input.rects.map(([x0,y0,x1,y1])=>{const x=x0-left,y=y0-bottom,w=x1-x0,h=y1-y0;if(input.kind==='highlight')return `${x} ${y} ${w} ${h} re f`;if(input.kind==='squiggly')return pdfSquigglyWave(x,y,w,h);const lineY=y+(input.kind==='strikeout'?h*.5:h*.1);return `${Math.max(.5,Math.min(1.5,h*.05))} w ${x} ${lineY} m ${x+w} ${lineY} l S`}).join('\n');
 const appearance=context.flateStream(`q /GS0 gs ${rgb} ${input.kind==='highlight'?'rg':'RG'}\n${commands}\nQ`,{Type:'XObject',Subtype:'Form',BBox:[0,0,width,height],Resources:{ExtGState:{GS0:state}}});
 const quadPoints=input.rects.flatMap(([x0,y0,x1,y1])=>[x0,y1,x1,y1,x0,y0,x1,y0]);const annotation=context.obj({Type:'Annot',Subtype:input.kind==='highlight'?'Highlight':input.kind==='underline'?'Underline':input.kind==='squiggly'?'Squiggly':'StrikeOut',Rect:[left,bottom,right,top],QuadPoints:quadPoints,C:[...color],CA:input.kind==='highlight'?.35:1,F:4,NM:PDFString.of('Adigun-'+crypto.randomUUID()),Contents:PDFString.of('Selected text '+input.kind),AP:{N:context.register(appearance)}});annotations.push(context.register(annotation));page.node.set(PDFName.of('Annots'),annotations);
 const output=await pdf.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:50});assertPdfBytes(output);await readPdf(output);return output;
}

/** At most 128 cycles/region (25,600 cubic segments per 100-region annotation).
 * All control points and half-stroke remain inside the selected region. */
export function pdfSquigglyWave(x:number,y:number,width:number,height:number){
 const stroke=Math.min(1.25,width*.04,height*.04),left=x+stroke/2,right=x+width-stroke/2,baseline=y+height*.13,amplitude=Math.min(1.5,height*.07);
 const cycles=Math.max(1,Math.min(128,Math.round(width/Math.max(2,height*.3)))),step=(right-left)/cycles;
 const n=(value:number)=>value.toFixed(6),commands=[`${n(stroke)} w ${n(left)} ${n(baseline)} m`];
 for(let index=0;index<cycles;index++){const start=left+index*step,mid=start+step/2,end=start+step;commands.push(`${n(start+step/6)} ${n(baseline+amplitude)} ${n(start+step/3)} ${n(baseline+amplitude)} ${n(mid)} ${n(baseline)} c`,`${n(start+step*2/3)} ${n(baseline-amplitude)} ${n(start+step*5/6)} ${n(baseline-amplitude)} ${n(end)} ${n(baseline)} c`);}
 return commands.join('\n')+'\nS';
}
