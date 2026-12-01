import {useEffect,useRef,useState} from 'react';
import type {Editor} from '@tiptap/core';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {docsStyleNames,selectedDocsStyle,canApplyDocsStyle,type DocsStyleName} from './docs-styles.ts';

export function DocsStyleGallery({editor,onApply}:{editor:Editor|undefined;onApply:(name:DocsStyleName)=>void}){
 const cards=useRef<HTMLDivElement>(null),[focusIndex,setFocusIndex]=useState(0);
 const selected=editor?selectedDocsStyle(editor):null,enabled=editor?canApplyDocsStyle(editor):false;
 useEffect(()=>{
  if(!selected)return;
  setFocusIndex(docsStyleNames.indexOf(selected));
  cards.current?.querySelector<HTMLElement>(`[data-style-name="${selected}"]`)?.scrollIntoView?.({block:'nearest',inline:'nearest'});
 },[selected]);
 return <div className="ribbon-group styles docs-style-gallery" data-style-gallery="docs-named-styles">
  <div ref={cards} className="style-cards" role="group" aria-label="Document styles">{docsStyleNames.map((name,index)=><button key={name} data-style-name={name} title={'Apply '+name} aria-label={'Apply style '+name} aria-pressed={selected===name} disabled={!enabled} tabIndex={focusIndex===index?0:-1} className={selected===name?'selected':''} onMouseDown={event=>event.preventDefault()} onClick={()=>onApply(name)} onFocus={event=>{setFocusIndex(index);event.currentTarget.scrollIntoView?.({block:'nearest',inline:'nearest'})}} onKeyDown={event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?docsStyleNames.length-1:Math.max(0,Math.min(docsStyleNames.length-1,index+(event.key==='ArrowRight'?1:-1)));
   cards.current?.querySelector<HTMLElement>(`[data-style-name="${docsStyleNames[next]}"]`)?.focus();
  }}><strong className={name.startsWith('Heading')?'heading-sample':name==='Title'?'title-sample':name==='Subtitle'?'subtitle-sample':''}>AaBbCc</strong><span>{name}</span></button>)}</div>
  <div className="style-scroll"><button aria-label="Previous styles" onClick={()=>cards.current?.scrollBy?.({left:-200,behavior:'smooth'})}><ChevronLeft size={12}/></button><button aria-label="Next styles" onClick={()=>cards.current?.scrollBy?.({left:200,behavior:'smooth'})}><ChevronRight size={12}/></button></div>
  <small>Styles</small>
 </div>;
}
