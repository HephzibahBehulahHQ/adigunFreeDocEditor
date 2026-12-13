import type {Node as ProseMirrorNode} from '@tiptap/pm/model';
export type SlideTextChangeContext={editor:Editor;before:ProseMirrorNode};
import {useLayoutEffect,useRef} from 'react';
import type {Editor} from '@tiptap/core';
import {createSlideTextEditor,readSlideRich,defaultSlideTextRich} from './slides-text-engine';
import {slideRichText,type SlideRich} from './slides-rich';
export function SlideText({tag,value,rich,label,className,onChange,placeholder='',onEditingEnd,onEditor,onRejected}:{tag:'h1'|'p';value:string;rich?:SlideRich;label:string;className?:string;placeholder?:string;onChange:(text:string,rich:SlideRich,formatting:boolean,context:SlideTextChangeContext)=>void|boolean;onEditingEnd?:()=>void;onEditor:(editor:Editor|undefined)=>void;onRejected:(message:string)=>void}){
 const host=useRef<HTMLDivElement>(null),engine=useRef<Editor|undefined>(undefined),callbacks=useRef({onChange,onEditingEnd,onEditor,onRejected});callbacks.current={onChange,onEditingEnd,onEditor,onRejected};
 const content=()=>defaultSlideTextRich(value,rich,tag==='h1');
 useLayoutEffect(()=>{
  const editor=createSlideTextEditor(value,content(),label,placeholder);engine.current=editor;
  host.current?.appendChild(editor.view.dom);if(tag==='h1'&&editor.isEmpty)editor.commands.setBold();
  const refresh=()=>{if(editor.isFocused)callbacks.current.onEditor(editor)};
  editor.on('focus',refresh);editor.on('selectionUpdate',refresh);editor.on('transaction',refresh);editor.on('blur',()=>callbacks.current.onEditingEnd?.());
  editor.on('update',({transaction})=>{const before=transaction.before.toJSON();try{const next=readSlideRich(editor),formatting=transaction.before.textContent===editor.state.doc.textContent&&!transaction.before.eq(editor.state.doc);if(callbacks.current.onChange(slideRichText(next),next,formatting,{editor,before:transaction.before})===false)editor.commands.setContent(before,{emitUpdate:false})}catch(error){editor.commands.setContent(before,{emitUpdate:false});callbacks.current.onRejected(error instanceof Error?error.message:'Unsupported slide text.')} refresh()});
  refresh();return()=>{engine.current=undefined;editor.destroy();callbacks.current.onEditor(undefined)};
 },[]);
 useLayoutEffect(()=>{const editor=engine.current;if(editor&&!editor.state.doc.eq(editor.schema.nodeFromJSON(content()))){editor.commands.setContent(content(),{emitUpdate:false});}},[value,rich]);
 return <div ref={host} className={(tag==='h1'?'slide-title ':'slide-body ')+(className??'')} data-slide-rich="slides-rich-fonts"/>;
}
