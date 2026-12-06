import type {Slide} from './model.ts';
import {insertEmptySlide} from './slides-create.ts';
export const slideLayouts=['Title Slide','Title and Content','Section Header','Blank'] as const;
export type SlideLayout=typeof slideLayouts[number];
export function isSlideLayout(value:unknown):value is SlideLayout{return typeof value==='string'&&(slideLayouts as readonly string[]).includes(value)}
export function slideLayoutCommand(id:string):{layout:SlideLayout;insert:boolean}|undefined{
 const match=/^slides\.(home|insert)\.(layout|new-slide)\.(.+)$/.exec(id);if(!match||match[1]==='insert'&&match[2]==='layout')return;
 const layout=slideLayouts.find(value=>value.toLowerCase().replace(/ /g,'-')===match[3]);if(layout)return {layout,insert:match[2]==='new-slide'};
}
export function planSlideLayout(slides:readonly Slide[],index:number,layout:SlideLayout,insert=false){
 if(!Number.isInteger(index)||index<0||index>=slides.length||!isSlideLayout(layout))throw Error('Choose an existing slide and a supported built-in layout.');
 if(slides[index].pptxScene)throw Error('Built-in layouts apply to template slides. Imported PowerPoint objects are preserved.');
 if(insert){if(slides.length>=200)throw Error('Keep a presentation within the supported 200-slide export limit.');const next=insertEmptySlide(slides,index);next.slides[next.index]={...next.slides[next.index],layout};return next;}
 return {slides:slides.map((slide,i)=>i===index?{...slide,layout}:slide),index};
}
export function slideLayoutGeometry(layout?:SlideLayout){
 if(layout!==undefined&&!isSlideLayout(layout))throw Error('Unsupported built-in slide layout.');
 if(layout==='Title Slide')return {title:{x:1,y:2,w:11.333333,h:1.6},body:{x:1,y:4,w:11.333333,h:1.4},align:'center' as const};
 if(layout==='Section Header')return {title:{x:1.2,y:2.4,w:10.9,h:1.4},body:{x:1.2,y:4,w:10.9,h:1.8},align:'left' as const};
 return {title:{x:1.45,y:1.45,w:10.8,h:1.25},body:{x:1.45,y:2.9,w:10.8,h:3.75},align:'left' as const};
}
export function slideLayoutStyle(layout?:SlideLayout){if(layout===undefined)return {};const g=slideLayoutGeometry(layout),box=(prefix:string,rect:{x:number;y:number;w:number;h:number})=>Object.fromEntries(Object.entries(rect).map(([key,value])=>[`--layout-${prefix}-${key}`,value/(key==='x'||key==='w'?40/3:7.5)*100+'%']));return {...box('title',g.title),...box('body',g.body),'--layout-align':g.align};}
