import type {Editor} from '@tiptap/core';
import {dispatchDocsAction} from './docs-history.ts';
export const shadingPalette=[['#ffffff','White'],['#fff2cc','Light yellow'],['#deebf7','Light blue'],['#e2f0d9','Light green'],['#fce4d6','Light orange'],['#d9d9d9','Light gray']] as const;
export function validShadingColour(value:string):string|null{
 if(!value.trim()||/^(inherit|initial|unset|revert|revert-layer)$/i.test(value.trim())||/var\(/i.test(value))return null;
 const style=document.createElement('span').style;style.backgroundColor=value.trim();return style.backgroundColor||null;
}
function blocks(editor:Editor){
 const result:{position:number;node:Editor['state']['doc']}[]=[];
 editor.state.doc.nodesBetween(editor.state.selection.from,editor.state.selection.to,(node,position)=>{
  if(!['paragraph','heading'].includes(node.type.name))return;
  result.push({position,node});return false;
 });return result;
}
export function readDocsShading(editor:Editor){
 const selected=blocks(editor),values=selected.map(({node})=>node.attrs.backgroundColor?(validShadingColour(node.attrs.backgroundColor)??node.attrs.backgroundColor):null);
 return {enabled:editor.isEditable&&selected.length>0,colour:values.length&&values.every(value=>value===values[0])?values[0]:undefined};
}
export function setDocsShading(editor:Editor,colour:string|null){
 if(!editor.isEditable)return false;
 const normalized=colour===null?null:validShadingColour(colour);if(colour!==null&&!normalized)return false;
 const selected=blocks(editor);if(!selected.length)return false;
 const tr=editor.state.tr;
 for(const {node,position}of selected)tr.setNodeMarkup(position,undefined,{...node.attrs,backgroundColor:normalized});
 if(!tr.doc.eq(editor.state.doc))dispatchDocsAction(editor,tr);return true;
}
