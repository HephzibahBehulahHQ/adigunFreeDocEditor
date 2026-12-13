import type {Editor} from '@tiptap/core';
import {Mark,type Node as PMNode} from '@tiptap/pm/model';
import {isDocsFontStyle,docsStyleEmphasis,docsEmphasisMarks,canUseDocsEmphasis,type DocsFontStyle} from './docs-font-style.ts';
import {TextSelection,type Selection} from '@tiptap/pm/state';
import {dispatchDocsAction} from './docs-history.ts';
export type DocsFontPatch={fontFamily?:string;fontSize?:string;color?:string;fontStyle?:DocsFontStyle;strike?:boolean};
export type DocsFontSnapshot=Readonly<{editor:Editor;doc:PMNode;selection:Selection;revision:number}>;
const revisions=new WeakMap<Editor,{value:number;doc:PMNode;selection:Selection}>();
function revision(editor:Editor){let entry=revisions.get(editor);if(!entry){entry={value:0,doc:editor.state.doc,selection:editor.state.selection};revisions.set(editor,entry);const tracked=entry;editor.on('transaction',()=>{if(editor.state.doc!==tracked.doc||!editor.state.selection.eq(tracked.selection)){tracked.value++;tracked.doc=editor.state.doc;tracked.selection=editor.state.selection}})}return entry.value}
export function captureDocsFontSettings(editor:Editor):DocsFontSnapshot{
 if(editor.isDestroyed||!editor.isEditable)throw Error('Open an editable document first.');
 if(!(editor.state.selection instanceof TextSelection)||editor.state.selection.empty)throw Error('Select text before changing its font settings.');
 return Object.freeze({editor,doc:editor.state.doc,selection:editor.state.selection,revision:revision(editor)});
}
export function assertDocsFontSnapshot(snapshot:DocsFontSnapshot,editor:Editor){
 if(editor!==snapshot.editor||editor.isDestroyed||!editor.isEditable)throw Error('The selected document is no longer editable. Reopen Font settings.');
 if(revision(editor)!==snapshot.revision||editor.state.doc!==snapshot.doc||!editor.state.selection.eq(snapshot.selection))throw Error('The document or selection changed. Reopen Font settings.');
}
export function validateDocsFontPatch(value:unknown):DocsFontPatch{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Choose a font, style, size or color.');
 const raw=value as Record<string,unknown>,result:DocsFontPatch={};
 if(!Object.keys(raw).length||Object.keys(raw).some(key=>!['fontFamily','fontSize','color','fontStyle','strike'].includes(key)))throw Error('Choose a font, style, size or color.');
 if(Object.hasOwn(raw,'fontFamily')){if(typeof raw.fontFamily!=='string'||!/[\p{L}\p{N}]/u.test(raw.fontFamily)||!/^[-\p{L}\p{N} _.]{1,128}$/u.test(raw.fontFamily.trim()))throw Error('Enter a single font name using letters, numbers, spaces, hyphens, underscores or periods (up to 128 characters).');result.fontFamily=raw.fontFamily.trim()}
 if(Object.hasOwn(raw,'fontSize')){const size=typeof raw.fontSize==='string'&&/^\d+(?:\.\d+)?(?:pt)?$/.test(raw.fontSize)?Number(raw.fontSize.replace(/pt$/,'')):NaN;if(!Number.isFinite(size)||size<1||size>200||!Number.isInteger(size*2))throw Error('Enter a size from 1 to 200 points in half-point steps.');result.fontSize=size+'pt'}
 if(Object.hasOwn(raw,'color')){if(typeof raw.color!=='string'||!/^#[a-f\d]{6}$/i.test(raw.color))throw Error('Choose a valid font color.');result.color=raw.color.toLowerCase()}
 if(Object.hasOwn(raw,'fontStyle')){if(!isDocsFontStyle(raw.fontStyle))throw Error('Choose Regular, Bold, Italic or Bold Italic.');result.fontStyle=raw.fontStyle}
 if(Object.hasOwn(raw,'strike')){if(typeof raw.strike!=='boolean')throw Error('Choose whether to use strikethrough.');result.strike=raw.strike}
 return result;
}
export function applyDocsFontSettings(snapshot:DocsFontSnapshot,editor:Editor,input:unknown):boolean{
 assertDocsFontSnapshot(snapshot,editor);const {fontStyle,strike,...patch}=validateDocsFontPatch(input),type=editor.schema.marks.textStyle,tr=editor.state.tr;let selected=0;
 editor.state.doc.nodesBetween(snapshot.selection.from,snapshot.selection.to,(node,position,parent)=>{
  if(!node.isText)return;selected++;
  if(!parent?.type.allowsMarkType(type)||node.marks.some(mark=>mark.type!==type&&(mark.type.excludes(type)||type.excludes(mark.type))))throw Error('This selection contains text that cannot accept these font settings.');
  let marks=fontStyle?docsEmphasisMarks(editor,node.marks,docsStyleEmphasis(fontStyle)):node.marks;
  if(strike!==undefined){const strikeType=editor.schema.marks.strike;marks=marks.filter(mark=>mark.type!==strikeType);if(strike)marks=Mark.setFrom([...marks,strikeType.create()])}
  const previous=marks.find(mark=>mark.type===type)?.attrs??{},attrs={...previous,...patch};
  // Preserve equivalent serialized colors instead of dirtying a no-op.
  if(patch.color&&previous.color){const before=document.createElement('span'),after=document.createElement('span');before.style.color=previous.color;after.style.color=patch.color;if(before.style.color&&before.style.color===after.style.color)attrs.color=previous.color}
  if(Object.keys(patch).length||fontStyle)marks=Mark.setFrom([...marks.filter(mark=>mark.type!==type),type.create(attrs)]);
  if(!canUseDocsEmphasis(editor,marks,parent))throw Error('This selection contains text that cannot accept these font settings.');
  if(Mark.sameSet(marks,node.marks))return;
  const from=Math.max(snapshot.selection.from,position),to=Math.min(snapshot.selection.to,position+node.nodeSize);
  for(const markType of [type,...(fontStyle?[editor.schema.marks.bold,editor.schema.marks.italic]:[]),...(strike!==undefined?[editor.schema.marks.strike]:[])])tr.removeMark(from,to,markType);
  for(const mark of marks)if(mark.type===type||fontStyle&&['bold','italic'].includes(mark.type.name)||strike!==undefined&&mark.type.name==='strike')tr.addMark(from,to,mark);
 });
 if(!selected)throw Error('Select text before changing its font settings.');if(tr.doc.eq(editor.state.doc))return false;
 dispatchDocsAction(editor,tr);if(!editor.state.doc.eq(tr.doc))throw Error('The document refused those font settings. Reopen Font settings.');return true;
}
