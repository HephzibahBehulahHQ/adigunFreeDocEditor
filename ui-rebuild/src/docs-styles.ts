import {dispatchDocsAction} from './docs-history.ts';
import {Extension,type Editor} from '@tiptap/core';
import {TextSelection} from '@tiptap/pm/state';

export const docsStyleNames=['Normal','No Spacing','Heading 1','Heading 2','Heading 3','Title','Subtitle'] as const;
export type DocsStyleName=typeof docsStyleNames[number];
type EditorNode=ReturnType<Editor['state']['doc']['child']>;

export function isDocsStyleName(value:unknown):value is DocsStyleName{return typeof value==='string'&&docsStyleNames.some(name=>name===value)}
export function styleHeadingLevel(style:unknown):number|undefined{
 if(typeof style!=='string')return;
 const match=/^Heading ([1-3])$/.exec(style);return match?Number(match[1]):undefined;
}
function blockStyle(node:EditorNode):DocsStyleName|undefined{
 if(isDocsStyleName(node.attrs.docStyle))return node.attrs.docStyle;
 if(node.type.name==='paragraph')return 'Normal';
 if(node.type.name==='heading'&&node.attrs.level<=3)return ('Heading '+node.attrs.level) as DocsStyleName;
}
function selectedBlocks(editor:Editor){
 const result:{position:number;node:EditorNode}[]=[];
 const {from,to}=editor.state.selection;
 editor.state.doc.nodesBetween(from,to,(node,position)=>{
  if(!['paragraph','heading','codeBlock'].includes(node.type.name))return;
  result.push({position,node});return false;
 });return result;
}
export function canApplyDocsStyle(editor:Editor){return editor.isEditable&&selectedBlocks(editor).length>0}
export function selectedDocsStyle(editor:Editor):DocsStyleName|null{
 const blocks=selectedBlocks(editor);if(!blocks.length)return null;
 const first=blockStyle(blocks[0].node);if(!first)return null;
 return blocks.every(({node})=>blockStyle(node)===first)?first:null;
}
export function docsHeadingLevel(node:EditorNode):number|undefined{
 if(isDocsStyleName(node.attrs.docStyle))return styleHeadingLevel(node.attrs.docStyle);
 return node.type.name==='heading'?Number(node.attrs.level):undefined;
}

/** A named style belongs to the paragraph, not a document-wide formatting flag.
 * Direct run formatting and supported block typography remain separate overrides. */
export function applyDocsStyle(editor:Editor,name:unknown){
 if(!isDocsStyleName(name)||!editor.isEditable)return false;
 const blocks=selectedBlocks(editor);if(!blocks.length)return false;
 const level=styleHeadingLevel(name),tr=editor.state.tr;
 let changed=false;const codeMappings:{position:number;text:string}[]=[];
 // Reverse order keeps original positions valid if a code block becomes several paragraphs.
 for(const {node,position}of [...blocks].reverse()){
  const resolved=editor.state.doc.resolve(position),index=resolved.index();
  let type=level?editor.schema.nodes.heading:editor.schema.nodes.paragraph;
  if(!resolved.parent.canReplaceWith(index,index+1,type))type=editor.schema.nodes.paragraph;
  const attrs={...node.attrs,docStyle:name,...(type.name==='heading'?{level}:{} )};
  const replacements=node.type.name==='codeBlock'
   ?node.textContent.split('\n').map(line=>type.create(attrs,line?editor.schema.text(line):undefined))
   :[type.create(attrs,node.content,node.marks)];
  const fragment=editor.schema.nodes.doc.create(null,replacements).content;
  if(!resolved.parent.canReplace(index,index+1,fragment))continue;
  if(node.type.name==='codeBlock'&&replacements.length>1){tr.replaceWith(position,position+node.nodeSize,fragment);codeMappings.push({position,text:node.textContent})}
  else tr.setNodeMarkup(position,type,attrs,node.marks);
  changed=true;
 }
 if(changed){
  if(codeMappings.length&&editor.state.selection instanceof TextSelection){
   const mappedPosition=(point:number)=>{
    const code=codeMappings.find(block=>point>=block.position+1&&point<=block.position+1+block.text.length);
    if(!code)return tr.mapping.map(point);
    const offset=point-code.position-1,before=code.text.slice(0,offset),line=before.split('\n').length-1;
    return tr.mapping.map(code.position,-1)+1+offset+line;
   };
   tr.setSelection(TextSelection.create(tr.doc,mappedPosition(editor.state.selection.anchor),mappedPosition(editor.state.selection.head)));
  }
  dispatchDocsAction(editor,tr);
 }
 return changed;
}

export const DocsStyles=Extension.create({
 name:'docsNamedStyles',priority:1000,
 addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:{docStyle:{
  default:null,
  parseHTML:element=>isDocsStyleName(element.getAttribute('data-doc-style'))?element.getAttribute('data-doc-style'):null,
  renderHTML:attrs=>{
   if(!isDocsStyleName(attrs.docStyle))return {};
   const level=styleHeadingLevel(attrs.docStyle);
   return {'data-doc-style':attrs.docStyle,...(level&&!Object.hasOwn(attrs,'level')?{role:'heading','aria-level':String(level)}:{})};
  },
 }}}]},
 addKeyboardShortcuts(){return {
  'Mod-Alt-0':()=>applyDocsStyle(this.editor,'Normal'),
  'Mod-Alt-1':()=>applyDocsStyle(this.editor,'Heading 1'),
  'Mod-Alt-2':()=>applyDocsStyle(this.editor,'Heading 2'),
  'Mod-Alt-3':()=>applyDocsStyle(this.editor,'Heading 3'),
 }},
});
