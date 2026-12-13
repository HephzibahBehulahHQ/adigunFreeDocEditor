import {PDFArray,PDFDict,PDFName,PDFNumber,PDFRef} from 'pdf-lib';
import {readPdf} from './pdf-engine.ts';
import {assertPdfBytes} from './pdf-source.ts';
export type PdfNoteMove={page:number;id:string;x:number;y:number};
/** Translate one existing standard indirect Text annotation; popup windows remain independent. */
export async function movePdfStickyNote(bytes:Uint8Array,input:PdfNoteMove){
 if(!input||typeof input!=='object'||!Number.isInteger(input.page)||typeof input.id!=='string'||!/^\d{1,8}R(?:\d{1,5})?$/.test(input.id)||!Number.isFinite(input.x)||!Number.isFinite(input.y))throw Error('Invalid sticky note position.');
 const pdf=await readPdf(bytes);if(input.page<1||input.page>pdf.getPageCount())throw Error('Select an existing PDF page.');
 const page=pdf.getPage(input.page-1),annotations=page.node.lookupMaybe(PDFName.of('Annots'),PDFArray);
 if(!annotations||annotations.size()>500)throw Error('Sticky notes are unavailable or exceed the supported limit.');
 let note:PDFDict|undefined;
 for(let index=0;index<annotations.size();index++){const ref=annotations.get(index);if(ref instanceof PDFRef&&ref.objectNumber+'R'+(ref.generationNumber||'')===input.id){const object=pdf.context.lookup(ref);if(object instanceof PDFDict)note=object;break}}
 if(!note||note.get(PDFName.of('Subtype'))?.toString()!=='/Text')throw Error('This sticky note is no longer available on the selected page.');
 const flagObject=note.get(PDFName.of('F')),flags=flagObject===undefined?0:pdf.context.lookup(flagObject);
 if(flags!==0&&!(flags instanceof PDFNumber))throw Error('This sticky note has unsupported flags.');
 const flagValue=flags instanceof PDFNumber?flags.asNumber():0;
 if(!Number.isSafeInteger(flagValue)||flagValue<0||flagValue>0xffffffff)throw Error('This sticky note has unsupported flags.');
 if(flagValue&(1|2|32|64|128))throw Error('This sticky note is hidden or locked and cannot be moved.');
 const rectangle=note.lookupMaybe(PDFName.of('Rect'),PDFArray);if(!rectangle||rectangle.size()!==4)throw Error('This sticky note has an invalid rectangle.');
 const rect=rectangle.asArray().map(value=>{const number=pdf.context.lookup(value);return number instanceof PDFNumber?number.asNumber():NaN}),[left,bottom,right,top]=rect,width=right-left,height=top-bottom,box=page.getCropBox();
 if(!rect.every(Number.isFinite)||width<=0||height<=0||![box.x,box.y,box.width,box.height].every(Number.isFinite)||box.width<=0||box.height<=0||left<box.x||bottom<box.y||right>box.x+box.width||top>box.y+box.height)throw Error('This sticky note must fit inside the PDF page.');
 if(input.x<box.x||input.y<box.y||input.x+width>box.x+box.width||input.y+height>box.y+box.height)throw Error('Move the sticky note inside the PDF page.');
 if(input.x===left&&input.y===bottom)return new Uint8Array(bytes);
 note.set(PDFName.of('Rect'),pdf.context.obj([input.x,input.y,input.x+width,input.y+height]));
 const output=await pdf.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:50});assertPdfBytes(output);await readPdf(output);return output;
}
