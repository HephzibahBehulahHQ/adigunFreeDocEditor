import {Extension,type Editor} from '@tiptap/core';
import {dispatchDocsAction} from './docs-history.ts';
import {validShadingColour} from './docs-shading.ts';
export const borderEdges=['top','right','bottom','left'] as const;
export type BorderEdge=typeof borderEdges[number];
export type BorderAction=BorderEdge|'all'|'none';
export const borderStyles=['solid','dashed','dotted','double'] as const;
const attr=(edge:BorderEdge)=>'border'+edge[0].toUpperCase()+edge.slice(1);
export const DocsBorders=Extension.create({
 name:'docsParagraphBorders',
 addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:Object.fromEntries(borderEdges.map(edge=>[attr(edge),{
  default:null,parseHTML:(element:HTMLElement)=>element.style.getPropertyValue('border-'+edge)||null,
  renderHTML:(attrs:Record<string,unknown>)=>attrs[attr(edge)]?{style:`border-${edge}: ${attrs[attr(edge)]}`}:{},
 }]))}]},
});
function blocks(editor:Editor){
 const result:{position:number;node:Editor['state']['doc']}[]=[];
 editor.state.doc.nodesBetween(editor.state.selection.from,editor.state.selection.to,(node,position)=>{
  if(!['paragraph','heading'].includes(node.type.name))return;result.push({position,node});return false;
 });return result;
}
export function readDocsBorders(editor:Editor){
 const selected=blocks(editor),values=selected.map(({node})=>borderEdges.map(edge=>node.attrs[attr(edge)]??null));
 const common=values.length&&values.every(value=>JSON.stringify(value)===JSON.stringify(values[0]))?values[0]:undefined;
 return {enabled:editor.isEditable&&selected.length>0,summary:!common?'Mixed':borderEdges.filter((_,index)=>common[index]&&common[index]!=='none').join(', ')||'None'};
}
export function setDocsBorders(editor:Editor,action:BorderAction,width=1,style:string='solid',colour='#000000'){
 if(!editor.isEditable||!['all','none',...borderEdges].includes(action))return false;
 const normalized=validShadingColour(colour);
 if(action!=='none'&&(!Number.isFinite(width)||width<.25||width>12||!borderStyles.some(value=>value===style)||!normalized))return false;
 const selected=blocks(editor);if(!selected.length)return false;
 const edges=action==='all'||action==='none'?borderEdges:[action],tr=editor.state.tr;
 for(const {node,position}of selected){const attrs={...node.attrs};for(const edge of edges)attrs[attr(edge as BorderEdge)]=action==='none'?null:`${width}pt ${style} ${normalized}`;tr.setNodeMarkup(position,undefined,attrs)}
 if(!tr.doc.eq(editor.state.doc))dispatchDocsAction(editor,tr);return true;
}
