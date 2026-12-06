import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import type {Editor} from '@tiptap/core';
import {ChevronDown} from 'lucide-react';
import {RibbonIcon} from './OfficeRibbon';
import './docs-ribbon-popover.css';
/** Compact reference-style trigger; the real formatting form remains mounted while open. */
export function DocsRibbonPopover({label,icon,editor,children,size='small'}:{size?:'small'|'large';label:string;icon:string;editor:Editor|undefined;children:ReactNode}){
 const[open,setOpen]=useState(false),[position,setPosition]=useState({top:0,left:0});
 const trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),anchor=useRef({left:0,top:0});const id=useId();
 function close(restore=true){setOpen(false);if(restore&&trigger.current?.isConnected)trigger.current.focus({preventScroll:true})}
 useEffect(()=>{setOpen(false)},[editor]);
 useEffect(()=>{
  if(!open)return;
  const fields=()=>[...panel.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')].filter(element=>element.getClientRects().length>0);
  (fields()[0]??panel.current)?.focus({preventScroll:true});
  const outside=(event:PointerEvent)=>{if(!panel.current?.contains(event.target as Node)&&!trigger.current?.contains(event.target as Node))close(false)};
  const scroll=(event:Event)=>{if(panel.current?.contains(event.target as Node))return;const rect=trigger.current?.getBoundingClientRect();if(!rect||Math.abs(rect.left-anchor.current.left)>.5||Math.abs(rect.top-anchor.current.top)>.5)close()};
  const dismiss=()=>close();
  const keys=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}
   if(event.key==='Tab'){const elements=fields(),first=elements[0],last=elements.at(-1);if(!first){event.preventDefault();panel.current?.focus({preventScroll:true})}else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus({preventScroll:true})}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus({preventScroll:true})}}
  };
  document.addEventListener('pointerdown',outside,true);document.addEventListener('scroll',scroll,true);document.addEventListener('keydown',keys,true);window.addEventListener('resize',dismiss);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('scroll',scroll,true);document.removeEventListener('keydown',keys,true);window.removeEventListener('resize',dismiss)};
 },[open]);
 return <><button ref={trigger} className={'docs-ribbon-popover-trigger'+(size==='large'?' is-large':'')} aria-label={label+' options'} title={label} aria-haspopup="dialog" aria-expanded={open} aria-controls={open?id:undefined} disabled={!editor} onMouseDown={event=>event.preventDefault()} onClick={()=>{if(open){close();return}const rect=trigger.current!.getBoundingClientRect();anchor.current={left:rect.left,top:rect.top};setPosition({top:rect.bottom+5,left:Math.max(8,Math.min(rect.left,window.innerWidth-304))});setOpen(true)}}><RibbonIcon name={icon} size={size==='large'?24:16}/>{size==='large'&&<span>{label}</span>}<ChevronDown size={10}/></button>{open&&createPortal(<div ref={panel} id={id} role="dialog" aria-label={label+' options'} tabIndex={-1} className="docs-ribbon-popover" data-docs-format-popover={label.toLowerCase()} style={{position:'fixed',...position,maxHeight:`calc(100vh - ${position.top+8}px)`}}>{children}</div>,document.body)}</>;
}
