import {degrees} from 'pdf-lib';
import {readPdf} from './pdf-engine.ts';
import {assertPdfBytes,pdfLimits} from './pdf-source.ts';
export type PdfPageEdit={type:'rotate';page:number;degrees:90|180|270}|{type:'delete';page:number}|{type:'insert-blank';page:number};
/** Page numbers are one-based; blank pages are inserted after the selected page. */
export async function editPdfPage(bytes:Uint8Array,edit:PdfPageEdit){
 const document=await readPdf(bytes),count=document.getPageCount();
 if(!Number.isInteger(edit.page)||edit.page<1||edit.page>count)throw Error('Select a page within the PDF.');
 const page=document.getPage(edit.page-1);
 if(edit.type==='rotate'){
  if(![90,180,270].includes(edit.degrees))throw Error('Rotation must be 90, 180 or 270 degrees.');
  page.setRotation(degrees((page.getRotation().angle+edit.degrees)%360));
 }else if(edit.type==='delete'){
  if(count===1)throw Error('A PDF must retain at least one page.');
  document.removePage(edit.page-1);
 }else if(edit.type==='insert-blank'){
  if(count>=pdfLimits.pages)throw Error('This PDF already has the maximum 200 pages.');
  const {width,height}=page.getSize();document.insertPage(edit.page,[width,height]);
 }else throw Error('Unsupported PDF page operation.');
 const output=await document.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:50});
 assertPdfBytes(output);await readPdf(output);
 return {bytes:output,pageCount:document.getPageCount(),page:edit.type==='insert-blank'?edit.page+1:Math.min(edit.page,document.getPageCount())};
}
