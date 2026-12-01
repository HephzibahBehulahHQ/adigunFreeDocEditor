import {dispatchDocsAction,runDocsAction} from './docs-history.ts';
import type {Editor} from '@tiptap/core';
import {DOMParser as SchemaParser,Fragment,Slice,type Node as SchemaNode} from '@tiptap/pm/model';
import {prepareDocsHtml} from './docs-format.ts';

export type PasteMode='source'|'merge'|'text';
export type ClipboardPayload={html?:string;text:string};
function unchanged(editor:Editor,state:Editor['state']){return !editor.isDestroyed&&editor.state.doc===state.doc&&editor.state.selection.eq(state.selection)}
export function selectedClipboardPayload(editor:Editor):ClipboardPayload{
 const {dom,text}=editor.view.serializeForClipboard(editor.state.selection.content());
 return {html:dom.innerHTML,text};
}
export function pasteDocsPayload(editor:Editor,payload:ClipboardPayload,mode:PasteMode){
 if(!editor.isEditable||(!payload.html&&!payload.text))return false;
 let html=mode==='text'||!payload.html?undefined:prepareDocsHtml(payload.html);
 if(html&&mode==='merge'){
  const template=document.createElement('template');template.innerHTML=html;
  for(const element of template.content.querySelectorAll('*')){
   element.removeAttribute('style');element.removeAttribute('class');element.removeAttribute('data-doc-style');
   element.removeAttribute('align');
  }
  html=template.innerHTML;
 }
 if(html){
  const container=document.createElement('div');container.innerHTML=html;
  let slice=SchemaParser.fromSchema(editor.schema).parseSlice(container,{preserveWhitespace:true});
  if(mode==='merge'){
   const destination=(editor.state.storedMarks??editor.state.selection.$from.marks()).filter(mark=>mark.type.name==='textStyle');
   const mergeNode=(node:SchemaNode):SchemaNode=>node.isText
    ?node.mark([...node.marks.filter(mark=>!['textStyle','highlight'].includes(mark.type.name)),...destination])
    :node.copy(Fragment.fromArray(Array.from({length:node.childCount},(_,index)=>mergeNode(node.child(index)))));
   slice=new Slice(Fragment.fromArray(Array.from({length:slice.content.childCount},(_,index)=>mergeNode(slice.content.child(index)))),slice.openStart,slice.openEnd);
  }
  dispatchDocsAction(editor,editor.state.tr.replaceSelection(slice).scrollIntoView());return true;
 }
 let text=payload.text;
 if(!text&&payload.html){
  const container=document.createElement('div');container.innerHTML=prepareDocsHtml(payload.html);
  const content=SchemaParser.fromSchema(editor.schema).parseSlice(container).content;text=content.textBetween(0,content.size,'\n');
 }
 if(!text)return false;
 const lines=text.replace(/\r\n?/g,'\n').split('\n');
 // Build nodes directly: clipboard text must never be interpreted as HTML.
 const nodes=lines.map(text=>({type:'paragraph',content:text?[{type:'text',text}]:[]}));
 return runDocsAction(editor,()=>editor.chain().insertContent(nodes).run());
}
export async function readDocsClipboard(editor:Editor,mode:PasteMode){
 const state=editor.state,clipboard=navigator.clipboard;
 if(!clipboard)throw Error('Clipboard access is unavailable. Use Ctrl+V in the document.');
 let payload:ClipboardPayload={text:''};
 try{
  if(clipboard.read){
   const items=await clipboard.read();
   for(const item of items){
    if(item.types.includes('text/html'))payload.html=await(await item.getType('text/html')).text();
    if(item.types.includes('text/plain'))payload.text=await(await item.getType('text/plain')).text();
    if(payload.html||payload.text)break;
   }
  }else if(clipboard.readText)payload.text=await clipboard.readText();
  else throw Error('unavailable');
 }catch{throw Error('Clipboard read was denied or unavailable. Use Ctrl+V in the document.');}
 if(!unchanged(editor,state))throw Error('The document or selection changed; paste was cancelled.');
 if(!pasteDocsPayload(editor,payload,mode))throw Error('The clipboard has no supported text or HTML content.');
 editor.view.focus();
}
export async function writeDocsClipboard(editor:Editor,cut=false){
 if(editor.state.selection.empty)throw Error('Select document content first.');
 if(cut&&!editor.isEditable)throw Error('This document is read-only.');
 const state=editor.state,payload=selectedClipboardPayload(editor),clipboard=navigator.clipboard;let rich=false;
 try{
  if(clipboard?.write&&typeof ClipboardItem!=='undefined'){
   rich=true;await clipboard.write([new ClipboardItem({'text/plain':new Blob([payload.text],{type:'text/plain'}),'text/html':new Blob([payload.html??''],{type:'text/html'})})]);
  }else if(clipboard?.writeText&&payload.text)await clipboard.writeText(payload.text);
  else throw Error('unavailable');
 }catch{throw Error('Clipboard write was denied or unavailable. Use Ctrl+C or Ctrl+X in the document.');}
 if(cut){
  if(!unchanged(editor,state))throw Error('The document or selection changed; cut was cancelled.');
  runDocsAction(editor,()=>editor.commands.deleteSelection());
 }
 if(!editor.isDestroyed)editor.view.focus();
 return rich?'rich':'text';
}
