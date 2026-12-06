import {useEffect,useLayoutEffect,useRef} from 'react';
/** Shared File flyout keyboard/outside dismissal; it never invokes document commands. */
export function useFileMenuDismiss(open:boolean,onClose:()=>void){
 const close=useRef(onClose);useLayoutEffect(()=>{close.current=onClose});
 useEffect(()=>{
  if(!open)return;
  const menu=document.querySelector<HTMLElement>('.file-menu'),trigger=document.querySelector<HTMLButtonElement>('.menu-button');
  if(!menu||!trigger)return;
  const items=()=>[...menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];items()[0]?.focus({preventScroll:true});
  const outside=(event:PointerEvent)=>{if(!menu.contains(event.target as Node)&&!trigger.contains(event.target as Node))close.current()};
  const keyboard=(event:KeyboardEvent)=>{
   if(document.querySelector('[aria-modal=true]'))return;
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close.current();trigger.focus({preventScroll:true});return;}
   if(event.key==='Tab'){close.current();trigger.focus({preventScroll:true});return;}
   if(!menu.contains(document.activeElement)&&document.activeElement!==trigger)return;
   if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
   event.preventDefault();const scope=document.activeElement?.closest('.file-new-menu')||menu;const buttons=[...scope.querySelectorAll<HTMLButtonElement>(scope===menu?':scope > button:not(:disabled)':'button:not(:disabled)')],index=buttons.indexOf(document.activeElement as HTMLButtonElement);
   buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus({preventScroll:true});
  };
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',keyboard);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',keyboard)};
 },[open]);
}
