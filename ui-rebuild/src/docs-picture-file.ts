import {inspectPng} from './tool-metadata.ts';

export const docsPictureFileLimits={inputBytes:5*1024*1024,outputBytes:8*1024*1024,pixels:16_000_000} as const;
export type DocsPictureSourceType='png'|'jpeg'|'gif'|'webp';
export type DocsPictureFile={src:string;alt:string;width:number;height:number;sourceType:DocsPictureSourceType;converted:boolean};
const pngSignature=[137,80,78,71,13,10,26,10];
const mime:Record<DocsPictureSourceType,string>={png:'image/png',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp'};
export function assertDocsPictureActive(signal?:AbortSignal){if(signal?.aborted)throw new DOMException('Picture loading was cancelled.','AbortError')}
export function assertDocsPictureInputSize(size:number){if(!Number.isSafeInteger(size)||size<=0||size>docsPictureFileLimits.inputBytes)throw Error('Choose a picture up to 5 MiB.');}
export function assertDocsPictureDimensions(width:number,height:number){if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>docsPictureFileLimits.pixels/height)throw Error('Picture dimensions must be positive and within 16 million pixels.');}
function text(bytes:Uint8Array,start:number,length:number){return String.fromCharCode(...bytes.subarray(start,start+length))}
/** Header detection only. The browser decoder must still accept the actual image. */
export function detectDocsPictureType(bytes:Uint8Array):DocsPictureSourceType{
 if(!(bytes instanceof Uint8Array))throw Error('Picture bytes are invalid.');
 if(bytes.length>=8&&pngSignature.every((byte,index)=>bytes[index]===byte))return 'png';
 if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpeg';
 if(bytes.length>=6&&['GIF87a','GIF89a'].includes(text(bytes,0,6)))return 'gif';
 if(bytes.length>=12&&text(bytes,0,4)==='RIFF'&&text(bytes,8,4)==='WEBP')return 'webp';
 throw Error('Choose a genuine PNG, JPEG, GIF or WebP picture.');
}
function pngDimensions(bytes:Uint8Array){const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);return {width:view.getUint32(16),height:view.getUint32(20)}}
/** Validates byte bounds and PNG structure before any browser image decoding. */
export function inspectDocsPictureInput(bytes:Uint8Array){
 assertDocsPictureInputSize(bytes.length);const sourceType=detectDocsPictureType(bytes);
 if(sourceType==='png'){inspectPng(bytes);const dimensions=pngDimensions(bytes);assertDocsPictureDimensions(dimensions.width,dimensions.height);return {sourceType,...dimensions}}
 // GIF carries logical-screen bounds at a fixed header offset. Other codecs are
 // checked against their actual decoded dimensions before canvas allocation.
 if(sourceType==='gif'){
  if(bytes.length<10)throw Error('GIF header is truncated.');const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),width=view.getUint16(6,true),height=view.getUint16(8,true);assertDocsPictureDimensions(width,height);
 }
 return {sourceType};
}
function pngDataUrl(bytes:Uint8Array){let binary='';for(let offset=0;offset<bytes.length;offset+=8192)binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));return 'data:image/png;base64,'+btoa(binary)}
function canvasPng(canvas:HTMLCanvasElement){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('The browser could not convert this picture to PNG.')),'image/png'))}

/** Local decoding only. Converted animated formats become one browser-decoded static frame. */
export async function loadDocsPictureFile(file:File,signal?:AbortSignal):Promise<DocsPictureFile>{
 assertDocsPictureActive(signal);assertDocsPictureInputSize(file.size);
 const buffer=await file.arrayBuffer();assertDocsPictureActive(signal);
 const bytes=new Uint8Array(buffer);assertDocsPictureInputSize(bytes.length);
 // Recheck the file metadata as well as the actual read result.
 assertDocsPictureInputSize(file.size);const input=inspectDocsPictureInput(bytes);
 if(typeof createImageBitmap!=='function')throw Error('This browser does not support local picture decoding (createImageBitmap).');
 let bitmap:ImageBitmap|undefined,canvas:HTMLCanvasElement|undefined;
 try{
  bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:mime[input.sourceType]}));assertDocsPictureActive(signal);
  const {width,height}=bitmap;assertDocsPictureDimensions(width,height);
  if(input.sourceType==='png'){
   if(input.width!==width||input.height!==height)throw Error('Decoded PNG dimensions disagree with its header.');
   assertDocsPictureActive(signal);return {src:pngDataUrl(bytes),alt:file.name,width,height,sourceType:'png',converted:false};
  }
  if(typeof document==='undefined')throw Error('This browser does not provide a picture conversion canvas.');
  // No canvas allocation happens before the actual decoded pixel bound is checked.
  canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d');if(!context)throw Error('This browser could not create a picture conversion canvas.');
  context.drawImage(bitmap,0,0,width,height);assertDocsPictureActive(signal);
  const output=await canvasPng(canvas);assertDocsPictureActive(signal);
  if(!Number.isSafeInteger(output.size)||output.size<=0||output.size>docsPictureFileLimits.outputBytes)throw Error('Converted PNG exceeds 8 MiB.');
  const outputBuffer=await output.arrayBuffer();assertDocsPictureActive(signal);const png=new Uint8Array(outputBuffer);
  if(png.length<=0||png.length>docsPictureFileLimits.outputBytes)throw Error('Converted PNG exceeds 8 MiB.');
  inspectPng(png);const dimensions=pngDimensions(png);assertDocsPictureDimensions(dimensions.width,dimensions.height);
  if(dimensions.width!==width||dimensions.height!==height)throw Error('Converted PNG dimensions disagree with the decoded picture.');
  assertDocsPictureActive(signal);return {src:pngDataUrl(png),alt:file.name,width,height,sourceType:input.sourceType,converted:true};
 }finally{
  try{if(canvas){canvas.width=0;canvas.height=0}}finally{bitmap?.close()}
 }
}
