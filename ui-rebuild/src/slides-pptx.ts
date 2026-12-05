import PptxGenJS from 'pptxgenjs';
import type {FileDoc} from './model.ts';

const invalidXml=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;
export const pptxMime='application/vnd.openxmlformats-officedocument.presentationml.presentation';
export async function exportSlidesPptx(doc:FileDoc):Promise<Uint8Array>{
 if(doc.kind!=='slides'||!Array.isArray(doc.slides)||doc.slides.length<1||doc.slides.length>200)throw Error('PPTX export requires a presentation with 1–200 slides.');
 let total=0;
 for(const slide of doc.slides)for(const key of ['title','subtitle','notes'] as const){const text=slide[key];if(typeof text!=='string'||text.length>32768||invalidXml.test(text))throw Error('PPTX text contains unsupported characters or exceeds 32768 characters per field.');total+=new TextEncoder().encode(text).length}
 if(total>1024*1024)throw Error('PPTX text exceeds the 1 MiB export limit.');
 if(typeof doc.name!=='string'||doc.name.length>1024||invalidXml.test(doc.name))throw Error('Unsupported presentation name.');
 const deck=new PptxGenJS();deck.layout='LAYOUT_WIDE';deck.author='AdigunFreeDocEditor';deck.company='Hephzibah Behulah';deck.title=doc.name;deck.subject='Editable presentation';deck.theme={headFontFace:'Calibri',bodyFontFace:'Calibri'};
 for(const source of doc.slides){
  const dark=source.theme==='Dark Tech',slide=deck.addSlide();slide.background={color:dark?'12243E':'FFFFFF'};
  slide.addShape(deck.ShapeType.rect,{x:0,y:0,w:.34,h:7.5,line:{transparency:100},fill:{color:'193D68'}});
  slide.addShape(deck.ShapeType.rect,{x:.34,y:0,w:.09,h:7.5,line:{transparency:100},fill:{color:'FF8A00'}});
  slide.addText(source.title,{x:1.45,y:1.45,w:10.8,h:1.25,margin:0,fontFace:'Calibri',fontSize:32,bold:true,color:dark?'FFFFFF':'193658',breakLine:false,fit:'shrink',valign:'middle'});
  slide.addText(source.subtitle,{x:1.45,y:2.9,w:10.8,h:3.75,margin:0,fontFace:'Calibri',fontSize:20,color:dark?'B4C6DE':'536F90',fit:'shrink',valign:'top'});
  slide.addNotes(source.notes);
 }
 const output=await deck.write({outputType:'uint8array',compression:true});
 const bytes=output instanceof Uint8Array?output:output instanceof ArrayBuffer?new Uint8Array(output):undefined;
 if(!bytes||bytes.length>16*1024*1024||bytes[0]!==80||bytes[1]!==75)throw Error('PPTX export did not produce a supported Office package.');return bytes;
}
