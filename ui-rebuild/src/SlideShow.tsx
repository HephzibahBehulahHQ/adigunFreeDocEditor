import {nativeSlideFreeObjects} from './slides-free-objects';
import {SlideTextBoxLayer} from './SlideTextBoxLayer';
import {slideAppearance,slideDesignStyle} from './slides-design';
import {slideLayoutStyle} from './slides-layout';
import {ImportedSlideScene} from './ImportedSlideScene';
import {SlideShapes} from './SlideShapes';
import {SlideRichView} from './SlideRichView';
import {useEffect,useRef} from 'react';
import type {Slide} from './model';
import './slide-show.css';

export function SlideShow({slides,index,onIndex,onClose,opener}:{slides:Slide[];index:number;onIndex:(index:number)=>void;onClose:()=>void;opener:HTMLElement|null}){
 const root=useRef<HTMLDivElement>(null),current=slides[index];
 useEffect(()=>{const previous=opener??document.activeElement;root.current?.focus();return()=>{if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});else document.querySelector<HTMLElement>('.slide-thumb.selected button')?.focus({preventScroll:true})}},[]);
 const move=(next:number)=>onIndex(Math.max(0,Math.min(slides.length-1,next)));
 return <div ref={root} className="presentation-show" data-slide-show="slides-playback" role="dialog" aria-modal="true" aria-label="Presentation slideshow" aria-describedby="presentation-help" tabIndex={-1} onClick={event=>event.stopPropagation()} onKeyDown={event=>{
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.key==='Tab'){const buttons=[...root.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')],first=buttons[0],last=buttons.at(-1),active=document.activeElement;if(event.shiftKey&&(active===first||active===root.current)){event.preventDefault();last?.focus()}else if(!event.shiftKey&&(active===last||active===root.current)){event.preventDefault();first?.focus()}return}
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();return}
  if([' ','Enter'].includes(event.key)&&event.target instanceof Element&&event.target.closest('button'))return;
  if(['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(event.key)){event.preventDefault();move(index+1)}
  else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(event.key)){event.preventDefault();move(index-1)}
  else if(event.key==='Home'){event.preventDefault();move(0)}else if(event.key==='End'){event.preventDefault();move(slides.length-1)}
 }}>
  <div data-slide-layout={current.pptxScene?undefined:current.layout} className={'presentation-slide'+(!current.pptxScene?' slide-designed':'')+(current.theme==='Dark Tech'?' presentation-dark':'')} aria-label="Presentation slide" style={current.pptxScene?{aspectRatio:current.pptxScene.width+'/'+current.pptxScene.height,width:`min(100vw, calc(100dvh * ${current.pptxScene.width} / ${current.pptxScene.height}))`}:{...slideDesignStyle(current),...slideLayoutStyle(current.layout)}}>
   {current.pptxScene?<ImportedSlideScene scene={current.pptxScene} readOnly/>:<><div className="presentation-accent" aria-hidden="true"/><SlideShapes shapes={current.shapes??[]} layer="back" readOnly/>{current.layout!=='Blank'&&<><h1 className="presentation-rich-title"><SlideRichView text={current.title} rich={current.titleRich}/></h1><p className="presentation-rich-body"><SlideRichView text={current.subtitle} rich={current.subtitleRich}/></p></>}<SlideShapes shapes={current.shapes??[]} layer="front" readOnly/><SlideTextBoxLayer boxes={nativeSlideFreeObjects(current)} color={slideAppearance(current).body} readOnly/></>}
  </div>
  <button className="presentation-exit" onClick={onClose} aria-label="Exit slideshow">×</button>
  <footer className="presentation-controls"><button disabled={index===0} onClick={()=>move(index-1)}>Previous slide</button><span role="status" aria-live="polite">Slide {index+1} of {slides.length}</span><button disabled={index===slides.length-1} onClick={()=>move(index+1)}>Next slide</button></footer>
  <span id="presentation-help" className="presentation-help">Arrow keys move slides. Home/End jump. Esc exits.</span>
 </div>;
}
