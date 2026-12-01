import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Editor} from '@tiptap/core';
import {Clipboard,ChevronDown} from 'lucide-react';
import {readDocsClipboard,type PasteMode} from './docs-clipboard';
export function DocsPasteControl({editor,onMessage}:{editor:Editor|undefined;onMessage:(message:string)=>void}){
 const[open,setOpen]=useState(false),[busy,setBusy]=useState(false);const[position,setPosition]=useState({top:0,left:0});const panel=useRef<HTMLDivElement>(null),root=useRef<HTMLDivElement>(null),toggle=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  if(!open)return;
  panel.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
  const close=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node)&&!panel.current?.contains(event.target as Node))setOpen(false)};
  const scroll=(event:Event)=>{if(!panel.current?.contains(event.target as Node))setOpen(false)};document.addEventListener('scroll',scroll,true);const resize=()=>setOpen(false);window.addEventListener('resize',resize);document.addEventListener('pointerdown',close);return()=>{document.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',resize);document.removeEventListener('pointerdown',close)};
 },[open]);
 async function paste(mode:PasteMode){
  setOpen(false);if(!editor)return;setBusy(true);
  try{await readDocsClipboard(editor,mode)}catch(error){onMessage(error instanceof Error?error.message:'Paste failed.')}finally{setBusy(false)}
 }
 return <div ref={root} className="docs-paste" data-clipboard-engine="docs-clipboard" onKeyDown={event=>{
  if(event.key==='Escape'){event.preventDefault();setOpen(false);toggle.current?.focus()}
  if(open&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
   event.preventDefault();const items=[...panel.current!.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')],index=items.indexOf(document.activeElement as HTMLButtonElement);
   items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
  }
 }}>
  <button className="tool-btn" aria-label="Paste" disabled={!editor||busy} onMouseDown={event=>event.preventDefault()} onClick={()=>paste('source')}><Clipboard size={18}/><span>Paste</span></button>
  <button ref={toggle} className="paste-dropdown" aria-label="Paste options" aria-haspopup="menu" aria-expanded={open} disabled={!editor||busy} onMouseDown={event=>event.preventDefault()} onClick={()=>{const rect=toggle.current?.getBoundingClientRect();if(rect)setPosition({top:rect.bottom+4,left:Math.max(8,Math.min(window.innerWidth-186,rect.left))});setOpen(!open)}}><ChevronDown size={12}/></button>
  {open&&createPortal(<div ref={panel} style={{position:'fixed',top:position.top,left:position.left}} className="docs-paste-menu" role="menu" aria-label="Paste formatting">{([['source','Keep Source'],['merge','Merge Formatting'],['text','Keep Text Only']] as const).map(([mode,label])=><button key={mode} role="menuitem" onMouseDown={event=>event.preventDefault()} onClick={()=>paste(mode)}>{label}</button>)}</div>,document.body)}
 </div>;
}
