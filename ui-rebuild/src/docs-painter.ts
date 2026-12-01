import type {Editor} from '@tiptap/core';
import type {Mark} from '@tiptap/pm/model';
import {closeHistory} from '@tiptap/pm/history';
import {TextSelection} from '@tiptap/pm/state';
const formattingMarks=['bold','italic','underline','strike','subscript','superscript','textStyle','highlight'];
export type DocsPaint={block:'paragraph'|'heading';attrs:Record<string,unknown>;marks:Mark[]};
/** The first selected run supplies formatting for a mixed source. Content and links are never copied. */
export function captureDocsPaint(editor:Editor):DocsPaint|null{
 const selection=editor.state.selection;if(!(selection instanceof TextSelection))return null;
 const block=selection.$from.parent;if(!['paragraph','heading'].includes(block.type.name))return null;
 let marks=editor.state.storedMarks??selection.$from.marks();
 if(!selection.empty){let found=false;editor.state.doc.nodesBetween(selection.from,selection.to,node=>{
  if(node.isText&&!found){marks=node.marks;found=true}return !found;
 })}
 return {block:block.type.name as DocsPaint['block'],attrs:{...block.attrs},marks:marks.filter(mark=>formattingMarks.includes(mark.type.name))};
}
export function applyDocsPaint(editor:Editor,paint:DocsPaint){
 if(!editor.isEditable||!(editor.state.selection instanceof TextSelection))return false;
 const {from,to,empty}=editor.state.selection,tr=editor.state.tr;let changed=false;
 editor.state.doc.nodesBetween(from,to,(node,position)=>{
  if(!['paragraph','heading'].includes(node.type.name))return;
  const resolved=editor.state.doc.resolve(position),index=resolved.index();let type=editor.schema.nodes[paint.block];
  if(!resolved.parent.canReplaceWith(index,index+1,type))type=editor.schema.nodes.paragraph;
  const attrs={...paint.attrs};
  // Preserve named heading semantics when a list schema requires its first paragraph.
  if(type.name==='paragraph'&&paint.block==='heading'&&!attrs.docStyle&&Number(attrs.level)<=3)attrs.docStyle='Heading '+attrs.level;
  tr.setNodeMarkup(position,type,attrs,node.marks);
  const start=Math.max(from,position+1),end=Math.min(to,position+node.nodeSize-1);
  if(start<end){
   for(const name of formattingMarks){const mark=editor.schema.marks[name];if(mark)tr.removeMark(start,end,mark)}
   for(const mark of paint.marks)tr.addMark(start,end,mark);
  }
  changed=true;return false;
 });
 if(!changed)return false;
 if(empty){const remaining=(editor.state.storedMarks??editor.state.selection.$from.marks()).filter(mark=>!formattingMarks.includes(mark.type.name));tr.setStoredMarks([...remaining,...paint.marks])}
 editor.view.dispatch(closeHistory(tr).scrollIntoView());return true;
}
