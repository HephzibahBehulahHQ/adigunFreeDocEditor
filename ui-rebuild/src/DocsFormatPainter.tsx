import {useEffect,useState} from 'react';
import type {Editor} from '@tiptap/core';
import {Paintbrush,Lock} from 'lucide-react';
import {applyDocsPaint,captureDocsPaint,type DocsPaint} from './docs-painter';
export function DocsFormatPainter({editor,onMessage}:{editor:Editor|undefined;onMessage:(message:string)=>void}){
 const[paint,setPaint]=useState<{format:DocsPaint;locked:boolean}|null>(null);
 useEffect(()=>{setPaint(null)},[editor]);
 useEffect(()=>{
  if(!editor||!paint)return;
  editor.view.dom.classList.add('format-painter-active');
  let pending:ReturnType<typeof setTimeout>|undefined;
  const apply=()=>{if(applyDocsPaint(editor,paint.format)){if(!paint.locked)setPaint(null)}};
  const mouseup=()=>{clearTimeout(pending);pending=setTimeout(apply,0)};
  const keyup=(event:KeyboardEvent)=>{if(['Shift','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))apply()};
  const cancel=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();setPaint(null)}};
  editor.view.dom.addEventListener('mouseup',mouseup);editor.view.dom.addEventListener('keyup',keyup);document.addEventListener('keydown',cancel);
  return()=>{clearTimeout(pending);editor.view.dom.classList.remove('format-painter-active');editor.view.dom.removeEventListener('mouseup',mouseup);editor.view.dom.removeEventListener('keyup',keyup);document.removeEventListener('keydown',cancel)};
 },[editor,paint]);
 function arm(locked:boolean){
  if(!editor)return;const format=captureDocsPaint(editor);
  if(!format){onMessage('Place the cursor in a paragraph or select source text first.');return}
  setPaint({format,locked});onMessage(locked?'Format Painter locked. Select targets; press Escape to cancel.':'Select target text or click a target paragraph. Escape cancels.');
 }
 return <button className={'tool-btn '+(paint?'active':'')} data-format-painter="docs-format-painter" aria-label="Format Painter" aria-pressed={!!paint} title="Format Painter — double-click to keep active; Escape to cancel" disabled={!editor?.isEditable} onMouseDown={event=>event.preventDefault()} onClick={()=>paint?setPaint(null):arm(false)} onDoubleClick={()=>arm(true)}><Paintbrush size={18}/><span>Format Painter{paint?.locked&&<Lock size={10}/>}</span></button>;
}
