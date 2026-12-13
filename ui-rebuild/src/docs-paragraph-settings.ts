import type {Editor} from '@tiptap/core';
import type {Node as PMNode} from '@tiptap/pm/model';
import {TextSelection,type Selection} from '@tiptap/pm/state';
import {dispatchDocsAction} from './docs-history.ts';

export type DocsParagraphPatch={textAlign?:'left'|'center'|'right'|'justify';lineHeight?:string};
export type DocsParagraphSnapshot=Readonly<{editor:Editor;doc:PMNode;selection:Selection;revision:number}>;
export type DocsParagraphSettingsSeed={alignment:string;alignmentHint?:string;lineMode:string;lineAt:string;lineHint?:string};
const revisions=new WeakMap<Editor,{value:number;doc:PMNode;selection:Selection}>();
function revision(editor:Editor){let entry=revisions.get(editor);if(!entry){entry={value:0,doc:editor.state.doc,selection:editor.state.selection};revisions.set(editor,entry);const tracked=entry;editor.on('transaction',()=>{if(editor.state.doc!==tracked.doc||!editor.state.selection.eq(tracked.selection)){tracked.value++;tracked.doc=editor.state.doc;tracked.selection=editor.state.selection}})}return entry.value}
function paragraphs(editor:Editor){
 const result:{node:PMNode;position:number}[]=[];
 editor.state.doc.nodesBetween(editor.state.selection.from,editor.state.selection.to,(node,position)=>{
  if(!node.isTextblock)return;
  if(!['paragraph','heading'].includes(node.type.name))throw Error('This selection contains a block that cannot accept these paragraph settings.');
  result.push({node,position});return false;
 });
 if(!result.length)throw Error('Place the cursor in a paragraph or select paragraphs first.');
 return result;
}
export function captureDocsParagraphSettings(editor:Editor):DocsParagraphSnapshot{
 if(editor.isDestroyed||!editor.isEditable)throw Error('Open an editable document first.');
 if(!(editor.state.selection instanceof TextSelection))throw Error('Place the cursor in a paragraph or select paragraphs first.');
 paragraphs(editor);return Object.freeze({editor,doc:editor.state.doc,selection:editor.state.selection,revision:revision(editor)});
}
export function assertDocsParagraphSnapshot(snapshot:DocsParagraphSnapshot,editor:Editor){
 if(editor!==snapshot.editor||editor.isDestroyed||!editor.isEditable)throw Error('The selected document is no longer editable. Reopen Paragraph settings.');
 if(revision(editor)!==snapshot.revision||editor.state.doc!==snapshot.doc||!editor.state.selection.eq(snapshot.selection))throw Error('The document or selection changed. Reopen Paragraph settings.');
}
const alignments:Record<string,DocsParagraphPatch['textAlign']>={Left:'left',Centered:'center',Right:'right',Justified:'justify'};
export function readDocsParagraphSettings(editor:Editor):DocsParagraphSettingsSeed{
 const selected=paragraphs(editor),common=(key:string,defaultValue:string)=>{const values=selected.map(({node})=>node.attrs[key]==null?defaultValue:String(node.attrs[key]));return values.every(value=>value===values[0])?values[0]:null};
 const alignment=common('textAlign','left'),line=common('lineHeight',''),label=Object.keys(alignments).find(key=>alignments[key]===alignment),numeric=line!==null&&/^\d+(?:\.\d+)?$/.test(line)&&Number(line)>=.5&&Number(line)<=10?String(Number(line)):undefined;
 return {alignment:label??'',alignmentHint:alignment===null?'Mixed':label?undefined:'Current: '+alignment,lineMode:numeric==='1'?'Single':numeric==='1.5'?'1.5 lines':numeric==='2'?'Double':numeric?'Multiple':'',lineAt:numeric??'',lineHint:numeric?undefined:line===null?'Mixed':line===''?'Style default':'Current: '+line};
}
export function validateDocsParagraphPatch(value:unknown):DocsParagraphPatch{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Choose paragraph alignment or line spacing.');
 const raw=value as Record<string,unknown>,result:DocsParagraphPatch={};
 if(!Object.keys(raw).length||Object.keys(raw).some(key=>!['textAlign','lineHeight'].includes(key)))throw Error('Choose paragraph alignment or line spacing.');
 if(Object.hasOwn(raw,'textAlign')){if(typeof raw.textAlign!=='string'||!['left','center','right','justify'].includes(raw.textAlign))throw Error('Choose Left, Centered, Right or Justified alignment.');result.textAlign=raw.textAlign as DocsParagraphPatch['textAlign']}
 if(Object.hasOwn(raw,'lineHeight')){if(typeof raw.lineHeight!=='string'||!/^\d*(?:\.\d+)?$/.test(raw.lineHeight)||raw.lineHeight===''||!Number.isFinite(Number(raw.lineHeight))||Number(raw.lineHeight)<.5||Number(raw.lineHeight)>10)throw Error('Enter a line-spacing multiple from 0.5 to 10.');result.lineHeight=String(Number(raw.lineHeight))}
 return result;
}
/** Interpret the existing reference-dialog labels, without treating line-unit
 * Before/After fields as point values or silently accepting other draft fields. */
export function docsParagraphDraftPatch(seed:DocsParagraphSettingsSeed,changes:Record<string,string|boolean>):DocsParagraphPatch{
 if(Object.keys(changes).some(key=>!['alignment','lineMode','lineAt'].includes(key)))throw Error('Restore the other settings before applying alignment or line spacing.');
 const patch:DocsParagraphPatch={};
 if(Object.hasOwn(changes,'alignment')){if(typeof changes.alignment!=='string'||!Object.hasOwn(alignments,changes.alignment))throw Error('Choose Left, Centered, Right or Justified alignment.');patch.textAlign=alignments[changes.alignment]}
 if(Object.hasOwn(changes,'lineMode')||Object.hasOwn(changes,'lineAt')){
  const mode=Object.hasOwn(changes,'lineMode')?changes.lineMode:seed.lineMode;
  if(mode==='Single')patch.lineHeight='1';else if(mode==='1.5 lines')patch.lineHeight='1.5';else if(mode==='Double')patch.lineHeight='2';else if(mode==='Multiple'){const at=Object.hasOwn(changes,'lineAt')?changes.lineAt:seed.lineAt;if(typeof at!=='string')throw Error('Enter a line-spacing multiple from 0.5 to 10.');patch.lineHeight=at}else throw Error('Choose Single, 1.5 lines, Double or Multiple line spacing.');
 }
 return validateDocsParagraphPatch(patch);
}
export function applyDocsParagraphSettings(snapshot:DocsParagraphSnapshot,editor:Editor,input:unknown):boolean{
 assertDocsParagraphSnapshot(snapshot,editor);const patch=validateDocsParagraphPatch(input),selected=paragraphs(editor),tr=editor.state.tr;
 for(const {node,position}of selected){
  const attrs={...node.attrs};
  if(patch.textAlign!==undefined&&(node.attrs.textAlign??'left')!==patch.textAlign)attrs.textAlign=patch.textAlign;
  if(patch.lineHeight!==undefined)attrs.lineHeight=patch.lineHeight;
  if(Object.keys(patch).some(key=>attrs[key]!==node.attrs[key]))tr.setNodeMarkup(position,undefined,attrs);
  if(patch.lineHeight!==undefined)node.descendants((child,offset)=>{
   const mark=child.marks.find(mark=>mark.type.name==='textStyle');if(!child.isText||!mark?.attrs.lineHeight)return;
   const attrs={...mark.attrs,lineHeight:null},from=position+1+offset,to=from+child.nodeSize;
   tr.removeMark(from,to,mark.type);if(Object.values(attrs).some(value=>value!==null&&value!==undefined))tr.addMark(from,to,mark.type.create(attrs));
  });
 }
 if(tr.doc.eq(editor.state.doc))return false;
 dispatchDocsAction(editor,tr);if(!editor.state.doc.eq(tr.doc))throw Error('The document refused those paragraph settings. Reopen Paragraph settings.');return true;
}
