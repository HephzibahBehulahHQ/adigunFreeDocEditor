import type {Slide} from './model.ts';
import {isPptxSlideScene,type PptxSceneImage,type PptxSceneText} from './pptx-scene.ts';
export const nativeSlideSize={width:40/3,height:7.5} as const;
export type NativeSlideFreeObject=PptxSceneText|PptxSceneImage;
/** Existing text-only projects keep their array order without metadata migration. */
export function nativeSlideFreeObjects(slide:Slide):readonly NativeSlideFreeObject[]{
 const objects:NativeSlideFreeObject[]=[...(slide.textBoxes??[]),...(slide.pictures??[])];
 if(slide.freeObjectOrder===undefined)return objects;
 const byId=new Map(objects.map(object=>[object.id,object]));return slide.freeObjectOrder.map(id=>byId.get(id)!);
}
export function isNativeSlidePictures(value:unknown):value is PptxSceneImage[]{return Array.isArray(value)&&value.length<=100&&value.every(image=>image?.kind==='image'&&image.crop===undefined&&typeof image.src==='string'&&/^data:image\/(png|jpeg);base64,/.test(image.src)&&(image.rotation===undefined||image.rotation===0)&&image.x>=0&&image.y>=0&&image.width>0&&image.height>0&&image.x+image.width<=1.000001&&image.y+image.height<=1.000001)&&isPptxSlideScene({version:1,...nativeSlideSize,background:'#FFFFFF',objects:value})}
export function validNativeFreeObjectOrder(slide:Slide){
 if(slide.pptxScene)return slide.pictures===undefined&&slide.freeObjectOrder===undefined;
 if(slide.textBoxes!==undefined&&!Array.isArray(slide.textBoxes)||slide.pictures!==undefined&&!isNativeSlidePictures(slide.pictures))return false;
 const objects=[...(slide.textBoxes??[]),...(slide.pictures??[])],ids=new Set(objects.map(object=>object?.id));if(objects.some(object=>!object||typeof object.id!=='string')||ids.size!==objects.length||objects.length>200)return false;
 const order=slide.freeObjectOrder;return order===undefined||Array.isArray(order)&&order.length===ids.size&&new Set(order).size===order.length&&order.every(id=>typeof id==='string'&&ids.has(id));
}
export function appendNativeFreeObjectOrder(slide:Slide,id:string){return [...nativeSlideFreeObjects(slide).map(object=>object.id),id]}
export function removeNativeFreeObjectOrder(slide:Slide,id:string){return slide.freeObjectOrder===undefined?{}:{freeObjectOrder:slide.freeObjectOrder.filter(candidate=>candidate!==id)}}
