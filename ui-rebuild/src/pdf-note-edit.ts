import {PDFArray,PDFDict,PDFHexString,PDFString,PDFName,PDFRef} from 'pdf-lib';
import {readPdf} from './pdf-engine.ts';
import {assertPdfBytes} from './pdf-source.ts';
export type PdfNoteEdit={page:number;id:string;contents?:string;remove?:boolean};
/** Matches PDF.js indirect annotation IDs without looking up arbitrary document references. */
export async function editPdfStickyNote(bytes:Uint8Array,input:PdfNoteEdit){
 if(!Number.isInteger(input.page)||typeof input.id!=='string'||!/^\d{1,8}R(?:\d{1,5})?$/.test(input.id)||input.remove!==undefined&&typeof input.remove!=='boolean')throw Error('Invalid sticky note selection.');
 if(!input.remove&&(typeof input.contents!=='string'||!input.contents.trim()||input.contents.length>2000))throw Error('Enter a sticky note containing 1–2000 characters.');
 const pdf=await readPdf(bytes);if(input.page<1||input.page>pdf.getPageCount())throw Error('Select an existing PDF page.');
 const annotations=pdf.getPage(input.page-1).node.lookupMaybe(PDFName.of('Annots'),PDFArray);let selected=-1;
 if(annotations&&annotations.size()>500)throw Error('PDF page annotations exceed the supported limit.');
 if(annotations)for(let index=0;index<annotations.size();index++){const ref=annotations.get(index);if(ref instanceof PDFRef&&ref.objectNumber+'R'+(ref.generationNumber||'')===input.id){selected=index;break}}
 if(!annotations||selected<0)throw Error('This sticky note is no longer available on the selected page.');
 const note=annotations.lookup(selected,PDFDict);if(note.get(PDFName.of('Subtype'))?.toString()!=='/Text')throw Error('The selected annotation is not a sticky note.');
 const current=pdf.context.lookup(note.get(PDFName.of('Contents')));
 if(!input.remove&&!note.has(PDFName.of('RC'))&&(current instanceof PDFString||current instanceof PDFHexString)&&current.decodeText()===input.contents)return new Uint8Array(bytes);
 if(input.remove){const selectedRef=annotations.get(selected);for(let index=annotations.size()-1;index>=0;index--){if(index===selected){annotations.remove(index);continue}const candidate=pdf.context.lookup(annotations.get(index));if(candidate instanceof PDFDict&&candidate.get(PDFName.of('Subtype'))?.toString()==='/Popup'&&candidate.get(PDFName.of('Parent'))?.toString()===selectedRef.toString())annotations.remove(index)}}else{note.set(PDFName.of('Contents'),PDFHexString.fromText(input.contents!));note.delete(PDFName.of('RC'));}
 const output=await pdf.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:50});assertPdfBytes(output);await readPdf(output);return output;
}
