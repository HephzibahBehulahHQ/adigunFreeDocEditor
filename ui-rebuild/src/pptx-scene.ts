import {isSlideRich,slideRichText,type SlideRich,type SlideAlignment} from './slides-rich.ts';
export type PptxSceneGeometry={id:string;x:number;y:number;width:number;height:number;rotation?:number;opacity?:number};
export type PptxSceneText=PptxSceneGeometry&{kind:'text';text:string;rich?:SlideRich;fontSize?:number;fontFamily?:string;color?:string;align?:SlideAlignment;verticalAlign?:'top'|'middle'|'bottom';fill?:string;margin?:number};
export type PptxSceneImage=PptxSceneGeometry&{kind:'image';src:string;alt?:string;flipH?:boolean;flipV?:boolean;crop?:{left:number;top:number;right:number;bottom:number}};
export type PptxSceneShape=PptxSceneGeometry&{kind:'shape';shape:'rectangle'|'roundedRectangle'|'ellipse'|'line'|'arrow'|'triangle';fill?:string;stroke?:string;lineWidth?:number};
export type PptxSceneObject=PptxSceneText|PptxSceneImage|PptxSceneShape;
/** Physical slide dimensions in inches; object geometry normalized to those dimensions. */
export type PptxSlideScene={version:1;width:number;height:number;background:string;objects:PptxSceneObject[]};
export const pptxSceneLimits={slides:200,objects:200,totalObjects:1000,textBytes:1024*1024,imageBytes:4*1024*1024,totalEncodedImages:12*1024*1024} as const;
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const number=(v:unknown,min:number,max:number)=>finite(v)&&v>=min&&v<=max;
const hex=(v:unknown)=>typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v);
const keys=(v:Record<string,unknown>,allowed:readonly string[])=>Object.keys(v).every(key=>allowed.includes(key));
const optional=(v:Record<string,unknown>,key:string,check:(value:unknown)=>boolean)=>v[key]===undefined||check(v[key]);
const validText=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(v);
export function isPptxRasterData(value:unknown):value is string{
 if(typeof value!=='string')return false;const match=/^data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);if(!match)return false;
 const data=match[2];if(data.length%4||data.length/4*3-(data.endsWith('==')?2:data.endsWith('=')?1:0)>pptxSceneLimits.imageBytes)return false;
 let head:string;try{head=atob(data.slice(0,Math.min(48,data.length)))}catch{return false}
 const pixels=(w:number,h:number)=>w>0&&h>0&&w*h<=32*1024*1024;
 const byte=(offset:number)=>head.charCodeAt(offset),big32=(offset:number)=>byte(offset)*16777216+byte(offset+1)*65536+byte(offset+2)*256+byte(offset+3);
 if(match[1]==='png')return head.startsWith('\x89PNG\r\n\x1a\n')&&head.slice(12,16)==='IHDR'&&pixels(big32(16),big32(20));
 if(match[1]==='gif')return (head.startsWith('GIF87a')||head.startsWith('GIF89a'))&&pixels(byte(6)+byte(7)*256,byte(8)+byte(9)*256);
 if(match[1]==='webp'){
  if(!head.startsWith('RIFF')||head.slice(8,12)!=='WEBP')return false;
  if(head.slice(12,16)==='VP8X')return pixels(1+byte(24)+byte(25)*256+byte(26)*65536,1+byte(27)+byte(28)*256+byte(29)*65536);
  if(head.slice(12,16)==='VP8 '&&head.slice(23,26)==='\x9d\x01\x2a')return pixels((byte(26)+byte(27)*256)&16383,(byte(28)+byte(29)*256)&16383);
  if(head.slice(12,16)==='VP8L'&&byte(20)===47){const bits=byte(21)+byte(22)*256+byte(23)*65536+byte(24)*16777216;return pixels((bits&16383)+1,((bits>>>14)&16383)+1)}return false;
 }
 if(!head.startsWith('\xff\xd8\xff'))return false;
 // Dimensions precede image data. Bound metadata scanning rather than decoding pixels.
 let jpeg:string;try{jpeg=atob(data.slice(0,Math.min(data.length,349524)))}catch{return false}
 for(let offset=2;offset+8<jpeg.length;){if(jpeg.charCodeAt(offset++)!==255)return false;while(jpeg.charCodeAt(offset)===255)offset++;const marker=jpeg.charCodeAt(offset++);if(marker===216||marker===1)continue;if(marker===217||marker===218)return false;const length=jpeg.charCodeAt(offset)*256+jpeg.charCodeAt(offset+1);if(length<2)return false;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return length>=7&&pixels(jpeg.charCodeAt(offset+5)*256+jpeg.charCodeAt(offset+6),jpeg.charCodeAt(offset+3)*256+jpeg.charCodeAt(offset+4));offset+=length}return false;
}
const geometry=['id','kind','x','y','width','height','rotation','opacity'];
export function isPptxSlideScene(value:unknown):value is PptxSlideScene{
 if(!plain(value)||!keys(value,['version','width','height','background','objects'])||value.version!==1||!number(value.width,.1,100)||!number(value.height,.1,100)||!hex(value.background)||!Array.isArray(value.objects)||value.objects.length>pptxSceneLimits.objects)return false;
 const ids=new Set<string>();let textBytes=0,images=0;
 for(const object of value.objects){
  if(!plain(object)||typeof object.id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(object.id)||ids.has(object.id)||!number(object.x,-8,8)||!number(object.y,-8,8)||!number(object.width,0,16)||!number(object.height,0,16)||!optional(object,'rotation',v=>number(v,-36000,36000))||!optional(object,'opacity',v=>number(v,0,1)))return false;ids.add(object.id);
  if(object.kind==='text'){
   if(!keys(object,[...geometry,'text','rich','fontSize','fontFamily','color','align','verticalAlign','fill','margin'])||!validText(object.text,32768)||!optional(object,'rich',v=>isSlideRich(v)&&slideRichText(v)===object.text)||!optional(object,'fontSize',v=>number(v,1,400))||!optional(object,'fontFamily',v=>typeof v==='string'&&v.length>0&&v.length<=200&&/^[\p{L}\p{N} _.,'\-]+$/u.test(v))||!optional(object,'color',hex)||!optional(object,'fill',hex)||!optional(object,'align',v=>['left','center','right','justify'].includes(v as string))||!optional(object,'verticalAlign',v=>['top','middle','bottom'].includes(v as string))||!optional(object,'margin',v=>number(v,0,200)))return false;
   textBytes+=new TextEncoder().encode(object.text as string).length;
  }else if(object.kind==='image'){
   if(!keys(object,[...geometry,'src','alt','flipH','flipV','crop'])||!isPptxRasterData(object.src)||!optional(object,'alt',v=>validText(v,2048))||!optional(object,'flipH',v=>typeof v==='boolean')||!optional(object,'flipV',v=>typeof v==='boolean'))return false;
   if(object.crop!==undefined){const crop=object.crop;if(!plain(crop)||Object.keys(crop).length!==4||!keys(crop,['left','top','right','bottom'])||!Object.values(crop).every(v=>number(v,0,1))||(crop.left as number)+(crop.right as number)>=1||(crop.top as number)+(crop.bottom as number)>=1)return false}
   images+=object.src.length;
  }else if(object.kind==='shape'){
   if(!keys(object,[...geometry,'shape','fill','stroke','lineWidth'])||!['rectangle','roundedRectangle','ellipse','line','arrow','triangle'].includes(object.shape as string)||!optional(object,'fill',hex)||!optional(object,'stroke',hex)||!optional(object,'lineWidth',v=>number(v,0,100)))return false;
  }else return false;
  if(textBytes>pptxSceneLimits.textBytes||images>pptxSceneLimits.totalEncodedImages)return false;
 }
 return true;
}
export function isPptxScenes(value:unknown):value is PptxSlideScene[]{
 if(!Array.isArray(value)||!value.length||value.length>pptxSceneLimits.slides)return false;let objects=0,text=0,images=0;
 for(const scene of value){if(!isPptxSlideScene(scene))return false;objects+=scene.objects.length;for(const item of scene.objects){if(item.kind==='text')text+=new TextEncoder().encode(item.text).length;if(item.kind==='image')images+=item.src.length}if(objects>pptxSceneLimits.totalObjects||text>pptxSceneLimits.textBytes||images>pptxSceneLimits.totalEncodedImages)return false}return true;
}
/** Writer handoff only: same ordered objects, geometry converted to inches without template slots. */
export function sceneObjectsInInches(scene:PptxSlideScene):PptxSceneObject[]{
 if(!isPptxSlideScene(scene))throw Error('Unsupported imported slide scene.');
 return scene.objects.map(object=>({...object,x:object.x*scene.width,y:object.y*scene.height,width:object.width*scene.width,height:object.height*scene.height}));
}
