import {Extension,type Editor} from '@tiptap/core';
import {closeHistory} from '@tiptap/pm/history';

export function spacingPoints(value:string):number|null{
 const match=/^([\d.]+)(pt|px)$/i.exec(value.trim());if(!match)return null;
 const points=Number(match[1])*(match[2].toLowerCase()==='px'?.75:1);
 return Number.isFinite(points)&&points>=0&&points<=600?Math.round(points*100)/100:null;
}
export const DocsParagraphSpacing=Extension.create({
 name:'docsParagraphSpacing',
 addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:{
  spacingBefore:{default:null,parseHTML:element=>spacingPoints(element.style.marginTop),renderHTML:attrs=>attrs.spacingBefore!==null?{style:`margin-top: ${attrs.spacingBefore}pt`}:{}},
  spacingAfter:{default:null,parseHTML:element=>spacingPoints(element.style.marginBottom),renderHTML:attrs=>attrs.spacingAfter!==null?{style:`margin-bottom: ${attrs.spacingAfter}pt`}:{}},
 }}]},
});
function blocks(editor:Editor){
 const result:{position:number;node:Editor['state']['doc']}[]=[];
 editor.state.doc.nodesBetween(editor.state.selection.from,editor.state.selection.to,(node,position)=>{
  if(!['paragraph','heading'].includes(node.type.name))return;
  result.push({position,node});return false;
 });return result;
}
export function readDocsSpacing(editor:Editor){
 const selected=blocks(editor);
 const common=(key:string):string|null=>{
  const values=selected.map(({node})=>node.attrs[key]===null||node.attrs[key]===undefined?'':String(node.attrs[key]));
  return values.length&&values.every(value=>value===values[0])?values[0]:null;
 };
 return {enabled:editor.isEditable&&selected.length>0,lineHeight:common('lineHeight'),before:common('spacingBefore'),after:common('spacingAfter')};
}
type SpacingKey='lineHeight'|'spacingBefore'|'spacingAfter';
export function setDocsSpacing(editor:Editor,key:SpacingKey,value:string|number|null){return setDocsSpacingBatch(editor,{[key]:value})}
export function setDocsSpacingBatch(editor:Editor,patch:Partial<Record<SpacingKey,string|number|null>>){
 if(!editor.isEditable)return false;
 const entries=Object.entries(patch);if(!entries.length)return false;
 for(const [key,value]of entries){
  if(!['lineHeight','spacingBefore','spacingAfter'].includes(key))return false;
  if(value!==null&&(String(value).trim()===''||!Number.isFinite(Number(value))||Number(value)<(key==='lineHeight'?.5:0)||Number(value)>(key==='lineHeight'?10:600)))return false;
 }
 const attrs=Object.fromEntries(entries.map(([key,value])=>[key,value===null?null:key==='lineHeight'?String(Number(value)):Number(value)]));
 const selected=blocks(editor);if(!selected.length)return false;
 const tr=editor.state.tr;
 for(const {node,position}of selected){
  tr.setNodeMarkup(position,undefined,{...node.attrs,...attrs});
  if(Object.hasOwn(patch,'lineHeight')){
   // Inline source line heights would override a paragraph setting. Clear only
   // that attribute across the complete paragraph, preserving all other marks.
   node.descendants((child,offset)=>{
    const mark=child.marks.find(mark=>mark.type.name==='textStyle');
    if(!child.isText||!mark?.attrs.lineHeight)return;
    const attrs={...mark.attrs,lineHeight:null},start=position+1+offset,end=start+child.nodeSize;
    tr.removeMark(start,end,mark.type);
    if(Object.values(attrs).some(value=>value!==null&&value!==undefined))tr.addMark(start,end,mark.type.create(attrs));
   });
  }
 }
 if(tr.doc.eq(editor.state.doc))return true;
 editor.view.dispatch(closeHistory(tr));return true;
}
