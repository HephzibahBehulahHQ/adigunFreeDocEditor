import {isSlideShapes,type SlideShape} from './slides-shapes.ts';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {isSlideRich,slideRichText,type SlideRich} from './slides-rich.ts';
import PptxGenJS from 'pptxgenjs';
import type {FileDoc} from './model.ts';

function richRuns(rich:SlideRich):PptxGenJS.TextProps[]{
 const runs:PptxGenJS.TextProps[]=[];
 for(const [index,p] of rich.content.entries()){
  const paragraph:PptxGenJS.TextProps[]=[];
  const softBreak=()=>{if(!paragraph.length)paragraph.push({text:'',options:{bold:false}});paragraph.push({text:'',options:{bold:false,softBreakBefore:true}})};
  for(const n of p.content??[]){
   if(n.type==='hardBreak'){softBreak();continue}
   const marks=n.marks??[],has=(type:string)=>marks.some(m=>m.type===type),attrs=marks.find(m=>m.type==='textStyle')?.attrs??{};
   const options:PptxGenJS.TextPropsOptions={bold:has('bold'),italic:has('italic'),underline:has('underline')?{style:'sng'}:undefined,strike:has('strike'),subscript:has('subscript'),superscript:has('superscript'),fontFace:attrs.fontFamily??undefined,fontSize:attrs.fontSize?parseFloat(attrs.fontSize):undefined,color:attrs.color?.slice(1),highlight:marks.find(m=>m.type==='highlight')?.attrs?.color?.slice(1)};
   n.text.split('\n').forEach((text,i)=>{if(i)softBreak();if(text)paragraph.push({text,options:{...options}})});
  }
  if(!paragraph.length)paragraph.push({text:'',options:{bold:false}});
  // One paragraph property record, then explicit paragraph boundaries. Passing
  // align on every run makes the writer introduce spurious paragraph breaks.
  paragraph[0].options={...paragraph[0].options,align:p.attrs?.textAlign??'left'};
  if(index<rich.content.length-1)paragraph.at(-1)!.options={...paragraph.at(-1)!.options,breakLine:true};
  runs.push(...paragraph);
 }
 return runs;
}
function addSlideShapes(deck:PptxGenJS,slide:PptxGenJS.Slide,shapes:SlideShape[]){
 for(const source of shapes){const type=source.type==='rectangle'?deck.ShapeType.rect:source.type==='oval'?deck.ShapeType.ellipse:source.type==='roundedRectangle'?deck.ShapeType.roundRect:deck.ShapeType.line;
  slide.addShape(type,{objectName:'Adigun shape '+source.id,x:source.x*(40/3),y:source.y*7.5,w:source.width*(40/3),h:source.height*7.5,fill:{color:source.fill.slice(1),transparency:source.type==='line'||source.type==='arrow'?100:0},line:{color:source.stroke.slice(1),width:source.lineWidth,transparency:source.lineWidth===0?100:0,endArrowType:source.type==='arrow'?'triangle':undefined}});
 }
}
const invalidXml=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;
export const pptxMime='application/vnd.openxmlformats-officedocument.presentationml.presentation';
export async function exportSlidesPptx(doc:FileDoc):Promise<Uint8Array>{
 if(doc.kind!=='slides'||!Array.isArray(doc.slides)||doc.slides.length<1||doc.slides.length>200)throw Error('PPTX export requires a presentation with 1–200 slides.');
 let total=0;
 for(const slide of doc.slides)for(const key of ['title','subtitle','notes'] as const){const text=slide[key];if(typeof text!=='string'||text.length>32768||invalidXml.test(text))throw Error('PPTX text contains unsupported characters or exceeds 32768 characters per field.');total+=new TextEncoder().encode(text).length}
 if(total>1024*1024)throw Error('PPTX text exceeds the 1 MiB export limit.');
 if(typeof doc.name!=='string'||doc.name.length>1024||invalidXml.test(doc.name))throw Error('Unsupported presentation name.');
 let richRecords=0;for(const source of doc.slides)for(const key of ['title','subtitle'] as const){const rich=source[key==='title'?'titleRich':'subtitleRich'];if(rich!==undefined){if(!isSlideRich(rich)||slideRichText(rich)!==source[key])throw Error('Unsupported or inconsistent rich slide text.');richRecords+=rich.content.reduce((n,p)=>n+1+(p.content?.length??0),0);if(richRecords>16384)throw Error('PPTX export exceeds the 16384 rich paragraph/run limit. Split the presentation or keep a native copy.')}}
 let shapeCount=0;for(const source of doc.slides){if(source.shapes!==undefined&&!isSlideShapes(source.shapes))throw Error('Unsupported or invalid slide shapes.');shapeCount+=source.shapes?.length??0;if(shapeCount>2000)throw Error('PPTX export supports at most 2000 shapes. Split the presentation or keep a native copy.')}
 const deck=new PptxGenJS();deck.layout='LAYOUT_WIDE';deck.author='AdigunFreeDocEditor';deck.company='Hephzibah Behulah';deck.title=doc.name;deck.subject='Editable presentation';deck.theme={headFontFace:'Calibri',bodyFontFace:'Calibri'};
 for(const source of doc.slides){
  const dark=source.theme==='Dark Tech',slide=deck.addSlide();slide.background={color:dark?'12243E':'FFFFFF'};
  slide.addShape(deck.ShapeType.rect,{x:0,y:0,w:.34,h:7.5,line:{transparency:100},fill:{color:'193D68'}});
  slide.addShape(deck.ShapeType.rect,{x:.34,y:0,w:.09,h:7.5,line:{transparency:100},fill:{color:'FF8A00'}});
  addSlideShapes(deck,slide,(source.shapes??[]).filter(s=>s.layer==='back'));
  slide.addText(source.titleRich?richRuns(source.titleRich):source.title,{objectName:'Adigun title',x:1.45,y:1.45,w:10.8,h:1.25,margin:0,fontFace:'Calibri',fontSize:32,bold:!source.titleRich,color:dark?'FFFFFF':'193658',breakLine:false,fit:'shrink',valign:'middle'});
  slide.addText(source.subtitleRich?richRuns(source.subtitleRich):source.subtitle,{objectName:'Adigun content',x:1.45,y:2.9,w:10.8,h:3.75,margin:0,fontFace:'Calibri',fontSize:20,color:dark?'B4C6DE':'536F90',fit:'shrink',valign:'top'});
  addSlideShapes(deck,slide,(source.shapes??[]).filter(s=>s.layer==='front'));
  slide.addNotes(source.notes);
 }
 const output=await deck.write({outputType:'uint8array',compression:true});
 const bytes=output instanceof Uint8Array?output:output instanceof ArrayBuffer?new Uint8Array(output):undefined;
 if(!bytes||bytes.length>16*1024*1024||bytes[0]!==80||bytes[1]!==75)throw Error('PPTX export did not produce a supported Office package.');
 // The writer repeats paragraph properties for each rich run. OOXML permits
 // one pPr at the paragraph start; keep its intended alignment and all runs.
 const files=unzipSync(bytes);for(const path of Object.keys(files))if(/^ppt\/slides\/slide\d+\.xml$/.test(path))files[path]=strToU8(strFromU8(files[path]).replace(/<a:p>[\s\S]*?<\/a:p>/g,paragraph=>{let first=true;return paragraph.replace(/<a:pPr(?:\s[^>]*)?(?:\/>|>[\s\S]*?<\/a:pPr>)/g,properties=>{if(first){first=false;return properties}return ''})}));
 const normalized=zipSync(files,{level:6});if(normalized.length>16*1024*1024)throw Error('PPTX export exceeds the 16 MiB output limit.');return normalized;
}
