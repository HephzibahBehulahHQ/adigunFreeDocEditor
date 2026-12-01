import type {Editor} from '@tiptap/core';
import type {Mark} from '@tiptap/pm/model';
import {TextSelection,AllSelection} from '@tiptap/pm/state';
import {closeHistory} from '@tiptap/pm/history';
export const docsCaseModes=[['sentence','Sentence case'],['lower','lowercase'],['upper','UPPERCASE'],['title','Capitalize Each Word'],['toggle','tOGGLE cASE']] as const;
export type DocsCaseMode=typeof docsCaseModes[number][0];
export function canChangeDocsCase(editor:Editor){return editor.isEditable&&(editor.state.selection instanceof TextSelection||editor.state.selection instanceof AllSelection)&&!editor.state.selection.empty&&!!editor.state.doc.textBetween(editor.state.selection.from,editor.state.selection.to)}
function convert(text:string,mode:DocsCaseMode){
 // Whole-string lowercase preserves contextual Unicode forms such as final sigma.
 // Per-code-point lengths map expansions back to each original run's marks.
 const lower=text.toLowerCase(),points:Array<{offset:number;size:number;text:string}>=[];let offset=0,lowerOffset=0,pending=true;
 for(const point of text){
  const size=point.length,lowerSize=point.toLowerCase().length,lowerPoint=lower.slice(lowerOffset,lowerOffset+lowerSize),upper=point.toUpperCase();let result=lowerPoint;
  if(mode==='upper')result=upper;
  else if(mode==='toggle')result=point!==point.toLowerCase()?lowerPoint:upper;
  else if(mode==='sentence'||mode==='title'){
   if(pending&&point.toLowerCase()!==upper){result=lowerPoint.toUpperCase();pending=false}
   if(mode==='sentence'&&/[.!?。！？]/u.test(point))pending=true;
   if(mode==='title'&&!/[\p{L}\p{M}\p{N}_'’]/u.test(point))pending=true;
  }
  points.push({offset,size,text:result});offset+=size;lowerOffset+=lowerSize;
 }return points;
}
export function changeDocsCase(editor:Editor,mode:DocsCaseMode){
 if(!canChangeDocsCase(editor)||!docsCaseModes.some(([key])=>key===mode))return false;
 const {from,to,anchor,head}=editor.state.selection;
 const segments:Array<{from:number;to:number;text:string;marks:readonly Mark[];block:number}>=[];
 editor.state.doc.nodesBetween(from,to,(node,position)=>{
  if(!node.isText)return;
  const start=Math.max(from,position),end=Math.min(to,position+node.nodeSize),resolved=editor.state.doc.resolve(start);
  segments.push({from:start,to:end,text:node.text!.slice(start-position,end-position),marks:node.marks,block:resolved.start()});
 });
 const edits:Array<{from:number;to:number;text:string;marks:readonly Mark[]}>=[];
 for(let index=0;index<segments.length;){
  const group=[segments[index++]];
  while(index<segments.length&&segments[index].block===group[0].block&&segments[index].from===group.at(-1)!.to)group.push(segments[index++]);
  const points=convert(group.map(run=>run.text).join(''),mode);let start=0,pointIndex=0;
  for(const segment of group){const end=start+segment.text.length;let text='';while(pointIndex<points.length&&points[pointIndex].offset<end)text+=points[pointIndex++].text;if(text!==segment.text)edits.push({...segment,text});start=end}
 }
 if(!edits.length)return true;
 const tr=editor.state.tr;
 for(const edit of [...edits].reverse()){if(edit.text)tr.replaceWith(edit.from,edit.to,editor.schema.text(edit.text,edit.marks));else tr.delete(edit.from,edit.to)}
 const mappedFrom=tr.mapping.map(from,-1),mappedTo=tr.mapping.map(to,1);
 tr.setSelection(editor.state.selection instanceof AllSelection?new AllSelection(tr.doc):TextSelection.create(tr.doc,anchor<=head?mappedFrom:mappedTo,anchor<=head?mappedTo:mappedFrom));
 editor.view.dispatch(closeHistory(tr));
 // Keep immediately following typing in its own undo group as well.
 editor.view.dispatch(closeHistory(editor.state.tr));return true;
}
