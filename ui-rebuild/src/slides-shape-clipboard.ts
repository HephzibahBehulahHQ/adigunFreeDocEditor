import {isSlideShapes,type SlideShape} from './slides-shapes.ts';

export const slideShapeClipboardFormat='adigun-slide-shapes';
export const slideShapeClipboardMaxBytes=64*1024;
export const slideShapeClipboardMime='application/x-adigun-slide-shapes+json';
const clone=(shapes:readonly SlideShape[]):SlideShape[]=>shapes.map(shape=>({...shape}));
function validate(shapes:readonly SlideShape[]){if(!isSlideShapes([...shapes]))throw Error('Use valid supported slide shapes.');}
function selection(shapes:readonly SlideShape[],selectedIds:readonly string[]){
 validate(shapes);
 if(!Array.isArray(selectedIds)||!selectedIds.length||selectedIds.length>100||new Set(selectedIds).size!==selectedIds.length||selectedIds.some(id=>!shapes.some(shape=>shape.id===id)))throw Error('Select one or more existing shapes with unique identifiers.');
 const ids=new Set(selectedIds);return clone(shapes.filter(shape=>ids.has(shape.id)));
}
function bounded(text:string){if(typeof text!=='string'||text.length>slideShapeClipboardMaxBytes||new TextEncoder().encode(text).length>slideShapeClipboardMaxBytes)throw Error('Shape clipboard data exceeds the 64 KiB limit.');}
/** Source order is authoritative, regardless of the order selection IDs were supplied. */
export function serializeSlideShapeClipboard(shapes:readonly SlideShape[],selectedIds:readonly string[]):string{
 const text=JSON.stringify({format:slideShapeClipboardFormat,version:1,shapes:selection(shapes,selectedIds)});bounded(text);return text;
}
/** Plain text and foreign/malformed objects are refused rather than interpreted as project data. */
export function parseSlideShapeClipboard(text:string):SlideShape[]{
 bounded(text);let payload:unknown;try{payload=JSON.parse(text)}catch{throw Error('Clipboard does not contain valid Adigun shape data.');}
 if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Clipboard does not contain supported Adigun shapes.');
 const value=payload as Record<string,unknown>;
 if(Object.keys(value).length!==3||Object.keys(value).some(key=>!['format','version','shapes'].includes(key))||value.format!==slideShapeClipboardFormat||value.version!==1||!isSlideShapes(value.shapes)||!value.shapes.length)throw Error('Clipboard does not contain supported Adigun shapes.');
 return clone(value.shapes);
}
/** Apply this cut plan only after the actual platform clipboard write has succeeded. */
export function planSlideShapeCut(shapes:readonly SlideShape[],selectedIds:readonly string[]){
 const clipboardText=serializeSlideShapeClipboard(shapes,selectedIds),removedIds=parseSlideShapeClipboard(clipboardText).map(shape=>shape.id),remove=new Set(removedIds);
 return {clipboardText,shapes:clone(shapes.filter(shape=>!remove.has(shape.id))),removedIds};
}
/** One immutable result is intended to become one existing SlideHistory transaction. */
export function planSlideShapePaste(target:readonly SlideShape[],text:string,idFactory:()=>string,offset=.025){
 validate(target);const source=parseSlideShapeClipboard(text);
 if(target.length+source.length>100)throw Error('A slide supports at most 100 shapes.');
 if(typeof idFactory!=='function'||!Number.isFinite(offset)||Math.abs(offset)>1)throw Error('Provide an identifier factory and a finite normalized offset.');
 // Use one translation for the entire selection, preserving relative geometry at slide edges.
 const dx=Math.max(-Math.min(...source.map(s=>s.x)),Math.min(offset,1-Math.max(...source.map(s=>s.x+s.width))));
 const dy=Math.max(-Math.min(...source.map(s=>s.y)),Math.min(offset,1-Math.max(...source.map(s=>s.y+s.height))));
 const used=new Set(target.map(shape=>shape.id));for(const shape of source)used.add(shape.id);
 const inserted=source.map(shape=>{
  let id='';for(let attempt=0;attempt<32;attempt++){const candidate=idFactory();if(typeof candidate!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(candidate))throw Error('Identifier factory returned an invalid shape identifier.');if(!used.has(candidate)){id=candidate;used.add(id);break}}
  if(!id)throw Error('Could not generate unique pasted shape identifiers.');
  return {...shape,id,x:shape.x+dx,y:shape.y+dy};
 });
 const shapes=[...clone(target),...inserted.map(shape=>({...shape}))];validate(shapes);
 return {shapes,inserted:clone(inserted),selectedIds:inserted.map(shape=>shape.id)};
}
