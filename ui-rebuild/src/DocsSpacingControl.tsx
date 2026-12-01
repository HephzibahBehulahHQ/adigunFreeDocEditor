import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Editor} from '@tiptap/core';
import {ListFilter} from 'lucide-react';
import {readDocsSpacing,setDocsSpacing,setDocsSpacingBatch} from './docs-spacing';
export function DocsSpacingControl({editor}:{editor:Editor|undefined}){
 const[open,setOpen]=useState(false),[line,setLine]=useState(''),[before,setBefore]=useState(''),[after,setAfter]=useState('');const[position,setPosition]=useState({top:0,left:0});const panel=useRef<HTMLFormElement>(null),root=useRef<HTMLDivElement>(null),toggle=useRef<HTMLButtonElement>(null);
 const values=editor?readDocsSpacing(editor):{enabled:false,lineHeight:null,before:null,after:null};
 useEffect(()=>{setOpen(false)},[editor]);
 useEffect(()=>{if(open)setLine(values.lineHeight&&Number.isFinite(Number(values.lineHeight))?values.lineHeight:'')},[open,values.lineHeight]);
 useEffect(()=>{if(open)setBefore(values.before??'')},[open,values.before]);
 useEffect(()=>{if(open)setAfter(values.after??'')},[open,values.after]);
 useEffect(()=>{
  if(!open)return;panel.current?.querySelector<HTMLButtonElement>('[data-spacing-choice]')?.focus();
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node)&&!panel.current?.contains(event.target as Node))setOpen(false)};
  const scroll=(event:Event)=>{if(!panel.current?.contains(event.target as Node))setOpen(false)};document.addEventListener('scroll',scroll,true);const close=()=>setOpen(false);window.addEventListener('resize',close);document.addEventListener('pointerdown',outside);return()=>{document.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',close);document.removeEventListener('pointerdown',outside)};
 },[open]);
 function apply(key:'lineHeight'|'spacingBefore'|'spacingAfter',value:string|number|null){if(editor)setDocsSpacing(editor,key,value)}
 return <div ref={root} className="docs-spacing-control" data-paragraph-spacing="docs-paragraph-spacing" onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();setOpen(false);toggle.current?.focus()}}}>
  <button ref={toggle} className="icon-btn" aria-label="Line & Paragraph Spacing" title="Line & Paragraph Spacing" aria-expanded={open} aria-haspopup="dialog" disabled={!values.enabled} onMouseDown={event=>event.preventDefault()} onClick={()=>{const rect=toggle.current?.getBoundingClientRect();if(rect)setPosition({top:rect.bottom+8,left:Math.max(8,Math.min(window.innerWidth-276,rect.right-260))});setOpen(!open)}}><ListFilter size={16}/></button>
  {open&&createPortal(<form ref={panel} style={{position:'fixed',top:position.top,left:position.left,maxHeight:`calc(100vh - ${position.top+8}px)`,overflowY:'auto'}} onSubmit={event=>{event.preventDefault();if(!editor)return;const patch={...(line!==''?{lineHeight:line}:{}),...(before!==''?{spacingBefore:before}:{}),...(after!==''?{spacingAfter:after}:{})};setDocsSpacingBatch(editor,patch)}} role="dialog" aria-label="Paragraph spacing" className="docs-spacing-panel"><strong>Line spacing</strong><div className="spacing-choices">{['1','1.15','1.5','2','2.5','3'].map(value=><button type="button" key={value} data-spacing-choice aria-label={'Line spacing '+value} aria-pressed={values.lineHeight===value} onMouseDown={event=>event.preventDefault()} onClick={()=>apply('lineHeight',value)}>{value}</button>)}</div>
   <label>Custom multiple<input aria-label="Custom line spacing" type="number" min="0.5" max="10" step="0.01" value={line} placeholder={values.lineHeight===null?'Mixed':values.lineHeight||'Style default'} onChange={event=>setLine(event.target.value)}/></label>
   <label>Before (pt)<input aria-label="Paragraph spacing before" type="number" min="0" max="600" step="0.01" value={before} placeholder={values.before===null?'Mixed':'Style default'} onChange={event=>setBefore(event.target.value)}/></label>
   <label>After (pt)<input aria-label="Paragraph spacing after" type="number" min="0" max="600" step="0.01" value={after} placeholder={values.after===null?'Mixed':'Style default'} onChange={event=>setAfter(event.target.value)}/></label>
   <div className="spacing-actions"><button type="submit" onMouseDown={event=>event.preventDefault()}>Apply spacing</button><button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>{if(editor)setDocsSpacingBatch(editor,{lineHeight:null,spacingBefore:null,spacingAfter:null});setLine('');setBefore('');setAfter('')}}>Use style defaults</button></div>
   <small>Blank fields retain the current spacing. Values apply to whole selected paragraphs.</small>
  </form>,document.body)}
 </div>;
}
