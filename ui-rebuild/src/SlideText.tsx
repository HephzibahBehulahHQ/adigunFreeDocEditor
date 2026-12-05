import {useLayoutEffect,useRef} from 'react';

// Keep the DOM's native editing/caret while publishing every input to project state.
// Reconcile only external changes; React never replaces the live editable children.
export function SlideText({tag:Tag,value,label,className,onChange,placeholder='',onEditingEnd}:{tag:'h1'|'p';value:string;label:string;className?:string;placeholder?:string;onChange:(text:string)=>void|boolean;onEditingEnd?:()=>void}){
 const element=useRef<HTMLElement|null>(null);
 useLayoutEffect(()=>{if(element.current&&(element.current.innerText??element.current.textContent??'').replace(/\r\n?/g,'\n')!==value)element.current.textContent=value},[value]);
 return <Tag ref={node=>{element.current=node}} className={className} data-slide-input="slides-live-input" data-placeholder={placeholder} aria-placeholder={placeholder||undefined} role="textbox" aria-label={label} aria-multiline="true" contentEditable="plaintext-only" suppressContentEditableWarning style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}} onBlur={onEditingEnd} onInput={event=>{const accepted=onChange((event.currentTarget.innerText??event.currentTarget.textContent??'').replace(/\r\n?/g,'\n'));if(accepted===false)event.currentTarget.textContent=value}}/>;
}
