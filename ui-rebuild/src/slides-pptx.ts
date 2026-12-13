import {nativeSlideFreeObjects} from './slides-free-objects.ts';
import {nativeSlideSize,validateSlideTextBoxDeck} from './slides-text-boxes.ts';
import {slideAppearance,slideGradientBackgroundXml,isSlideBackground} from './slides-design.ts';
import {slideLayoutGeometry} from './slides-layout.ts';
import {isPptxScenes,sceneObjectsInInches} from './pptx-scene.ts';
import {isSlideShapes,type SlideShape} from './slides-shapes.ts';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {isSlideRich,slideRichText,type SlideRich} from './slides-rich.ts';
import PptxGenJS from 'pptxgenjs';
import type {FileDoc} from './model.ts';

function richRuns(rich:SlideRich,fallback:'left'|'center'='left'):PptxGenJS.TextProps[]{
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
  paragraph[0].options={...paragraph[0].options,align:p.attrs?.textAlign??fallback};
  if(index<rich.content.length-1)paragraph.at(-1)!.options={...paragraph.at(-1)!.options,breakLine:true};
  runs.push(...paragraph);
 }
 return runs;
}
const xmlText=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
function importedTextXml(object:import('./pptx-scene.ts').PptxSceneText){
 const rich=object.rich??{type:'doc',content:object.text.split('\n').map(text=>({type:'paragraph',content:text?[{type:'text',text}]:[]}))} as SlideRich;
 return rich.content.map(paragraph=>{const align=paragraph.attrs?.textAlign??object.align??'left';const runs=(paragraph.content??[]).map(node=>{if(node.type==='hardBreak')return '<a:br/>';const marks=node.marks??[],has=(type:string)=>marks.some(mark=>mark.type===type),style=marks.find(mark=>mark.type==='textStyle')?.attrs??{},font=style.fontFamily??object.fontFamily??'Arial',size=style.fontSize?parseFloat(style.fontSize)*(style.fontSize.endsWith('px')?.75:1):object.fontSize??18,color=style.color??object.color??'#000000',highlight=marks.find(mark=>mark.type==='highlight')?.attrs?.color;const properties='<a:rPr lang="en-US" sz="'+Math.round(size*100)+'" b="'+(has('bold')?'1':'0')+'" i="'+(has('italic')?'1':'0')+'"'+(has('underline')?' u="sng"':'')+(has('strike')?' strike="sngStrike"':'')+(has('superscript')?' baseline="30000"':has('subscript')?' baseline="-25000"':'')+'><a:solidFill><a:srgbClr val="'+color.slice(1)+'"><a:alpha val="'+Math.round((object.opacity??1)*100000)+'"/></a:srgbClr></a:solidFill>'+(highlight?'<a:highlight><a:srgbClr val="'+highlight.slice(1)+'"/></a:highlight>':'')+'<a:latin typeface="'+xmlText(font)+'"/></a:rPr>';return node.text.split('\n').map(text=>'<a:r>'+properties+'<a:t xml:space="preserve">'+xmlText(text)+'</a:t></a:r>').join('<a:br/>')}).join('');return '<a:p><a:pPr algn="'+({left:'l',center:'ctr',right:'r',justify:'just'}[align])+'"/>'+runs+'<a:endParaRPr lang="en-US" sz="'+Math.round((object.fontSize??18)*100)+(rich.content.some(p=>p.content?.some(node=>node.type==='text'))?'"/>':'"><a:solidFill><a:srgbClr val="'+(object.color??'#000000').slice(1)+'"/></a:solidFill><a:latin typeface="'+xmlText(object.fontFamily??'Arial')+'"/></a:endParaRPr>')+'</a:p>'}).join('');
}
function addSlideShapes(deck:PptxGenJS,slide:PptxGenJS.Slide,shapes:SlideShape[],width=40/3,height=7.5){
 for(const source of shapes){const type=source.type==='rectangle'?deck.ShapeType.rect:source.type==='oval'?deck.ShapeType.ellipse:source.type==='roundedRectangle'?deck.ShapeType.roundRect:deck.ShapeType.line;
  slide.addShape(type,{objectName:'Adigun shape '+source.id,x:source.x*width,y:source.y*height,w:source.width*width,h:source.height*height,fill:{color:source.fill.slice(1),transparency:source.type==='line'||source.type==='arrow'?100:0},line:{color:source.stroke.slice(1),width:source.lineWidth,transparency:source.lineWidth===0?100:0,endArrowType:source.type==='arrow'?'triangle':undefined}});
 }
}
const invalidXml=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;
export const pptxMime='application/vnd.openxmlformats-officedocument.presentationml.presentation';
function explicitTextBoxXml(shape:string,object:import('./pptx-scene.ts').PptxSceneText){const marked=shape.replace(/<p:cNvSpPr\b[^>]*>/,tag=>/\btxBox=/.test(tag)?tag.replace(/\btxBox="[^"]*"/,'txBox="1"'):tag.replace(/\/?>$/,ending=>' txBox="1"'+ending));return marked.replace(/(<p:txBody>[\s\S]*?<a:lstStyle\/>)[\s\S]*?<\/p:txBody>/,(_match,head:string)=>head+importedTextXml(object)+'</p:txBody>')}

export async function exportSlidesPptx(doc:FileDoc):Promise<Uint8Array>{
 if(doc.kind!=='slides'||!Array.isArray(doc.slides)||doc.slides.length<1||doc.slides.length>200)throw Error('PPTX export requires a presentation with 1–200 slides.');
 let total=0;
 for(const slide of doc.slides)for(const key of ['title','subtitle','notes'] as const){const text=slide[key];if(typeof text!=='string'||text.length>32768||invalidXml.test(text))throw Error('PPTX text contains unsupported characters or exceeds 32768 characters per field.');total+=new TextEncoder().encode(text).length}
 if(total>1024*1024)throw Error('PPTX text exceeds the 1 MiB export limit.');
 if(typeof doc.name!=='string'||doc.name.length>1024||invalidXml.test(doc.name))throw Error('Unsupported presentation name.');
 let richRecords=0;for(const source of doc.slides)for(const key of ['title','subtitle'] as const){const rich=source[key==='title'?'titleRich':'subtitleRich'];if(rich!==undefined){if(!isSlideRich(rich)||slideRichText(rich)!==source[key])throw Error('Unsupported or inconsistent rich slide text.');richRecords+=rich.content.reduce((n,p)=>n+1+(p.content?.length??0),0);if(richRecords>16384)throw Error('PPTX export exceeds the 16384 rich paragraph/run limit. Split the presentation or keep a native copy.')}}
 let shapeCount=0;for(const source of doc.slides){if(source.shapes!==undefined&&!isSlideShapes(source.shapes))throw Error('Unsupported or invalid slide shapes.');shapeCount+=source.shapes?.length??0;if(shapeCount>2000)throw Error('PPTX export supports at most 2000 shapes. Split the presentation or keep a native copy.')}
 const importedScenes=doc.slides.flatMap(source=>source.pptxScene?[source.pptxScene]:[]);if(importedScenes.length&&!isPptxScenes(importedScenes))throw Error('Imported presentation scenes exceed supported export limits.');
 if(!validateSlideTextBoxDeck(doc.slides))throw Error('Unsupported or over-budget native text boxes.');
 const deck=new PptxGenJS();deck.layout='LAYOUT_WIDE';deck.author='AdigunFreeDocEditor';deck.company='Hephzibah Behulah';deck.title=doc.name;deck.subject='Editable presentation';deck.theme={headFontFace:'Calibri',bodyFontFace:'Calibri'};
 const firstScene=importedScenes[0];if(firstScene&&doc.slides.some(source=>!source.pptxScene))throw Error('This project mixes imported and template slide layouts. Keep an editable native copy; mixed-layout PowerPoint export is not supported.');if(firstScene){deck.defineLayout({name:'IMPORTED',width:firstScene.width,height:firstScene.height});deck.layout='IMPORTED';if(importedScenes.some(scene=>scene.width!==firstScene.width||scene.height!==firstScene.height))throw Error('A PowerPoint export requires one consistent slide size.');}
 for(const source of doc.slides){
  if(source.pptxScene&&(source.background!==undefined||source.layout!==undefined))throw Error('Imported PowerPoint scenes cannot use template background/layout metadata.');
  if(source.background!==undefined&&!isSlideBackground(source.background))throw Error('Use a supported solid or linear-gradient slide background.');
  if(source.pptxScene){const scene=source.pptxScene,slide=deck.addSlide();slide.background={color:scene.background.slice(1)};for(const [index,object]of sceneObjectsInInches(scene).entries()){const box={x:object.x,y:object.y,w:object.width,h:object.height,rotate:object.rotation??0};const transparency=(1-(object.opacity??1))*100;if(object.kind==='text'){slide.addText(object.rich?richRuns(object.rich):object.text,{...box,objectName:'Adigun imported text '+object.id,fontSize:object.fontSize??18,fontFace:object.fontFamily??'Arial',color:(object.color??'#000000').slice(1),align:object.align??'left',valign:object.verticalAlign==='middle'?'middle':object.verticalAlign==='bottom'?'bottom':'top',margin:object.margin??0,transparency,fill:object.fill?{color:object.fill.slice(1),transparency}:undefined});}else if(object.kind==='image'){slide.addImage({...box,objectName:'Adigun imported image '+index,data:object.src,altText:object.alt,flipH:object.flipH,flipV:object.flipV,transparency});}else{const shape=object.shape==='rectangle'?deck.ShapeType.rect:object.shape==='roundedRectangle'?deck.ShapeType.roundRect:object.shape==='ellipse'?deck.ShapeType.ellipse:object.shape==='triangle'?deck.ShapeType.triangle:deck.ShapeType.line;slide.addShape(shape,{...box,objectName:'Adigun imported shape '+index,fill:{color:object.fill?.slice(1)??'FFFFFF',transparency:object.fill?transparency:100},line:{color:object.stroke?.slice(1)??'000000',width:object.lineWidth??1,transparency:object.stroke&&(object.lineWidth??1)>0?transparency:100,endArrowType:object.shape==='arrow'?'triangle':undefined}});}}addSlideShapes(deck,slide,source.shapes??[],scene.width,scene.height);slide.addNotes(source.notes);continue}
  const geometry=slideLayoutGeometry(source.layout),appearance=slideAppearance(source),slide=deck.addSlide();slide.background={color:appearance.background.slice(1)};
  if(source.layout!=='Blank'){slide.addShape(deck.ShapeType.rect,{x:0,y:0,w:.34,h:7.5,line:{transparency:100},fill:{color:appearance.accent.slice(1)}});slide.addShape(deck.ShapeType.rect,{x:.34,y:0,w:.09,h:7.5,line:{transparency:100},fill:{color:appearance.secondary.slice(1)}});}
  addSlideShapes(deck,slide,(source.shapes??[]).filter(shape=>shape.layer==='back'));
  if(source.layout!=='Blank'){slide.addText(source.titleRich?richRuns(source.titleRich,geometry.align):source.title,{objectName:'Adigun title',...geometry.title,align:source.titleRich?undefined:geometry.align,margin:0,fontFace:'Calibri',fontSize:32,bold:!source.titleRich,color:appearance.title.slice(1),breakLine:false,fit:'shrink',valign:'middle'});slide.addText(source.subtitleRich?richRuns(source.subtitleRich,geometry.align):source.subtitle,{objectName:'Adigun content',...geometry.body,align:source.subtitleRich?undefined:geometry.align,margin:0,fontFace:'Calibri',fontSize:20,color:appearance.body.slice(1),fit:'shrink',valign:'top'});}
  addSlideShapes(deck,slide,(source.shapes??[]).filter(shape=>shape.layer==='front'));
  for(const object of nativeSlideFreeObjects(source)){if(object.kind==='image'){slide.addImage({objectName:'Adigun picture '+object.id,data:object.src,altText:object.alt,x:object.x*nativeSlideSize.width,y:object.y*nativeSlideSize.height,w:object.width*nativeSlideSize.width,h:object.height*nativeSlideSize.height,transparency:(1-(object.opacity??1))*100,flipH:object.flipH,flipV:object.flipV});continue}slide.addText(object.rich?richRuns(object.rich):object.text,{objectName:'Adigun text box '+object.id,x:object.x*nativeSlideSize.width,y:object.y*nativeSlideSize.height,w:object.width*nativeSlideSize.width,h:object.height*nativeSlideSize.height,fontFace:object.fontFamily??'Calibri',fontSize:object.fontSize??18,color:(object.color??appearance.body).slice(1),align:object.align??'left',valign:object.verticalAlign==='middle'?'middle':object.verticalAlign==='bottom'?'bottom':'top',margin:object.margin??0,transparency:(1-(object.opacity??1))*100,fill:object.fill?{color:object.fill.slice(1),transparency:(1-(object.opacity??1))*100}:undefined});}
  slide.addNotes(source.notes);
 }
 const output=await deck.write({outputType:'uint8array',compression:true});
 const bytes=output instanceof Uint8Array?output:output instanceof ArrayBuffer?new Uint8Array(output):undefined;
 if(!bytes||bytes.length>16*1024*1024||bytes[0]!==80||bytes[1]!==75)throw Error('PPTX export did not produce a supported Office package.');
 // The writer repeats paragraph properties for each rich run. OOXML permits
 // one pPr at the paragraph start; keep its intended alignment and all runs.
 const files=unzipSync(bytes);for(const [slideIndex,source]of doc.slides.entries()){if(!source.pptxScene)continue;const path='ppt/slides/slide'+(slideIndex+1)+'.xml';let xml=strFromU8(files[path]);for(const [index,object]of source.pptxScene.objects.entries()){if(object.kind==='text'){xml=xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g,shape=>shape.includes('name=\"Adigun imported text '+object.id+'\"')?explicitTextBoxXml(shape,object):shape);continue}if(object.kind!=='image'||!object.crop)continue;xml=xml.replace(/<p:pic>[\s\S]*?<\/p:pic>/g,pic=>{if(!pic.includes('name=\"Adigun imported image '+index+'\"'))return pic;const crop=object.crop!,attrs=Object.entries(crop).map(([key,value])=>key[0]+'=\"'+Math.round(value*100000)+'\"').join(' ');return pic.replace(/<a:srcRect[^>]*\/>/g,'').replace(/(<a:blip[\s\S]*?<\/a:blip>|<a:blip[^>]*\/>)/,'$1<a:srcRect '+attrs+'/>')});}files[path]=strToU8(xml)}for(const path of Object.keys(files))if(/^ppt\/slides\/slide\d+\.xml$/.test(path))files[path]=strToU8(strFromU8(files[path]).replace(/<a:p>[\s\S]*?<\/a:p>/g,paragraph=>{let first=true;return paragraph.replace(/<a:pPr(?:\s[^>]*)?(?:\/>|>[\s\S]*?<\/a:pPr>)/g,properties=>{if(first){first=false;return properties}return ''})}));
 for(const [index,source]of doc.slides.entries()){
  const path='ppt/slides/slide'+(index+1)+'.xml';
  if(!source.pptxScene&&source.textBoxes?.length){let xml=strFromU8(files[path]);const appearance=slideAppearance(source);for(const object of source.textBoxes){const resolved={...object,color:object.color??appearance.body};xml=xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g,shape=>shape.includes('name="Adigun text box '+object.id+'"')?explicitTextBoxXml(shape,resolved):shape)}files[path]=strToU8(xml)}
  if(!source.pptxScene&&source.background?.type==='linear-gradient'){const xml=strFromU8(files[path]);if(!/<p:bg>[\s\S]*?<\/p:bg>/.test(xml))throw Error('Unsupported background structure.');files[path]=strToU8(xml.replace(/<p:bg>[\s\S]*?<\/p:bg>/,slideGradientBackgroundXml(source.background)))}
  const names=new Set((source.shapes??[]).filter(shape=>shape.lineWidth===0).map(shape=>'Adigun shape '+shape.id));if(!names.size)continue;let matched=0;files[path]=strToU8(strFromU8(files[path]).replace(/<p:sp>[\s\S]*?<\/p:sp>/g,object=>{const name=/<p:cNvPr\b[^>]*\bname="([^"]*)"/.exec(object)?.[1];if(!name||!names.has(name))return object;matched++;return object.replace(/<a:ln\b[^>]*>/,tag=>/\bw="\d+"/.test(tag)?tag.replace(/\bw="\d+"/,'w="0"'):tag.endsWith('/>')?tag.slice(0,-2)+' w="0"/>':tag.slice(0,-1)+' w="0">')}));if(matched!==names.size)throw Error('Unsupported zero-outline shape mapping.');
 }
 const normalized=zipSync(files,{level:6});if(normalized.length>16*1024*1024)throw Error('PPTX export exceeds the 16 MiB output limit.');return normalized;
}
