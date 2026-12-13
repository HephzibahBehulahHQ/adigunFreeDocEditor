import type {Editor} from '@tiptap/core';
import {Mark,type Node as PMNode} from '@tiptap/pm/model';
import {isDocsFontStyle,docsStyleEmphasis,docsEmphasisMarks,canUseDocsEmphasis,type DocsFontStyle} from './docs-font-style.ts';
import {TextSelection,type Selection} from '@tiptap/pm/state';
import {dispatchDocsAction} from './docs-history.ts';
export type DocsFontPatch={fontFamily?:string;fontSize?:string;color?:string;fontStyle?:DocsFontStyle;strike?:boolean;superscript?:boolean;subscript?:boolean;underline?:boolean};
/** Links have independent CSS underlining; do not call its removal a direct None style. */
export function readDocsUnderline(editor:Editor){
 const values=new Set<boolean>();let linked=false;
 const read=(marks:readonly Mark[])=>{values.add(marks.some(mark=>mark.type.name==='underline'));linked ||=marks.some(mark=>mark.type.name==='link')};
 if(editor.state.selection.empty)read(editor.state.storedMarks??editor.state.selection.$from.marks());
 else editor.state.doc.nodesBetween(editor.state.selection.from,editor.state.selection.to,node=>{if(node.isText)read(node.marks);else if(node.marks.some(mark=>mark.type.name==='link'))linked=true});
 return {underline:values.size>1?null:values.has(true),underlineHint:linked?'Hyperlink underlining':values.size>1?'Mixed':undefined};
}
export function assertDocsUnderlineSelection(editor:Editor,patch:DocsFontPatch){
 if(patch.underline!==undefined&&readDocsUnderline(editor).underlineHint==='Hyperlink underlining')throw Error('Select text without hyperlinks to change its underline style.');
}
type Script='superscript'|'subscript';
/** Read semantic direct marks only; no inherited Word baseline override is implied. */
export function readDocsScripts(editor:Editor){
 const values={superscript:new Set<boolean>(),subscript:new Set<boolean>()};
 const read=(marks:readonly Mark[])=>{for(const key of ['superscript','subscript'] as const)values[key].add(marks.some(mark=>mark.type.name===key))};
 if(editor.state.selection.empty)read(editor.state.storedMarks??editor.state.selection.$from.marks());
 else editor.state.doc.nodesBetween(editor.state.selection.from,editor.state.selection.to,node=>{if(node.isText)read(node.marks)});
 return {superscript:values.superscript.size>1?null:values.superscript.has(true),subscript:values.subscript.size>1?null:values.subscript.has(true)};
}
function scriptMarks(editor:Editor,marks:readonly Mark[],change:Pick<DocsFontPatch,Script>){
 const removeSuper=change.superscript!==undefined||change.subscript===true,removeSub=change.subscript!==undefined||change.superscript===true;
 const next=marks.filter(mark=>!(removeSuper&&mark.type.name==='superscript'||removeSub&&mark.type.name==='subscript'));
 if(change.superscript)next.push(editor.schema.marks.superscript.create());if(change.subscript)next.push(editor.schema.marks.subscript.create());return Mark.setFrom(next);
}
/** Visible toolbar and actual editor shortcuts use the same mutually exclusive transition. */
export function toggleDocsScript(editor:Editor,channel:Script):boolean{
 if(editor.isDestroyed||!editor.isEditable||!(editor.state.selection instanceof TextSelection))return false;
 const change={[channel]:readDocsScripts(editor)[channel]!==true},tr=editor.state.tr,{from,to,$from}=editor.state.selection;
 if(from===to){const marks=scriptMarks(editor,editor.state.storedMarks??$from.marks(),change);if(!canUseDocsEmphasis(editor,marks,$from.parent))return false;const doc=editor.state.doc,selection=editor.state.selection;tr.setStoredMarks(marks);dispatchDocsAction(editor,tr);return editor.state.doc.eq(doc)&&editor.state.selection.eq(selection)&&Mark.sameSet(editor.state.storedMarks??editor.state.selection.$from.marks(),marks)}
 let selected=0,valid=true;
 editor.state.doc.nodesBetween(from,to,(node,position,parent)=>{
  if(!node.isText)return;selected++;const marks=scriptMarks(editor,node.marks,change);if(!parent||!canUseDocsEmphasis(editor,marks,parent)){valid=false;return}
  const start=Math.max(from,position),end=Math.min(to,position+node.nodeSize);for(const key of ['superscript','subscript'] as const)tr.removeMark(start,end,editor.schema.marks[key]);for(const mark of marks)if(['superscript','subscript'].includes(mark.type.name))tr.addMark(start,end,mark);
 });
 if(!selected||!valid||tr.doc.eq(editor.state.doc))return false;dispatchDocsAction(editor,tr);return editor.state.doc.eq(tr.doc);
}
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
 if(!Object.keys(raw).length||Object.keys(raw).some(key=>!['fontFamily','fontSize','color','fontStyle','strike','superscript','subscript','underline'].includes(key)))throw Error('Choose a font, style, size or color.');
 if(Object.hasOwn(raw,'fontFamily')){if(typeof raw.fontFamily!=='string'||!/[\p{L}\p{N}]/u.test(raw.fontFamily)||!/^[-\p{L}\p{N} _.]{1,128}$/u.test(raw.fontFamily.trim()))throw Error('Enter a single font name using letters, numbers, spaces, hyphens, underscores or periods (up to 128 characters).');result.fontFamily=raw.fontFamily.trim()}
 if(Object.hasOwn(raw,'fontSize')){const size=typeof raw.fontSize==='string'&&/^\d+(?:\.\d+)?(?:pt)?$/.test(raw.fontSize)?Number(raw.fontSize.replace(/pt$/,'')):NaN;if(!Number.isFinite(size)||size<1||size>200||!Number.isInteger(size*2))throw Error('Enter a size from 1 to 200 points in half-point steps.');result.fontSize=size+'pt'}
 if(Object.hasOwn(raw,'color')){if(typeof raw.color!=='string'||!/^#[a-f\d]{6}$/i.test(raw.color))throw Error('Choose a valid font color.');result.color=raw.color.toLowerCase()}
 if(Object.hasOwn(raw,'fontStyle')){if(!isDocsFontStyle(raw.fontStyle))throw Error('Choose Regular, Bold, Italic or Bold Italic.');result.fontStyle=raw.fontStyle}
 if(Object.hasOwn(raw,'strike')){if(typeof raw.strike!=='boolean')throw Error('Choose whether to use strikethrough.');result.strike=raw.strike}
 for(const key of ['superscript','subscript','underline'] as const)if(Object.hasOwn(raw,key)){if(typeof raw[key]!=='boolean')throw Error('Choose a valid on or off value for this font effect.');result[key]=raw[key]}
 if(result.superscript===true&&result.subscript===true)throw Error('Choose either Superscript or Subscript.');
 return result;
}
export function applyDocsFontSettings(snapshot:DocsFontSnapshot,editor:Editor,input:unknown):boolean{
 assertDocsFontSnapshot(snapshot,editor);const validated=validateDocsFontPatch(input);assertDocsUnderlineSelection(editor,validated);const {fontStyle,strike,superscript,subscript,underline,...patch}=validated,type=editor.schema.marks.textStyle,tr=editor.state.tr;let selected=0;
 editor.state.doc.nodesBetween(snapshot.selection.from,snapshot.selection.to,(node,position,parent)=>{
  if(!node.isText)return;selected++;
  if(!parent?.type.allowsMarkType(type)||node.marks.some(mark=>mark.type!==type&&(mark.type.excludes(type)||type.excludes(mark.type))))throw Error('This selection contains text that cannot accept these font settings.');
  let marks=fontStyle?docsEmphasisMarks(editor,node.marks,docsStyleEmphasis(fontStyle)):node.marks;
  if(strike!==undefined){const strikeType=editor.schema.marks.strike;marks=marks.filter(mark=>mark.type!==strikeType);if(strike)marks=Mark.setFrom([...marks,strikeType.create()])}
  if(superscript!==undefined||subscript!==undefined)marks=scriptMarks(editor,marks,{superscript,subscript});
  if(underline!==undefined){const underlineType=editor.schema.marks.underline;marks=marks.filter(mark=>mark.type!==underlineType);if(underline)marks=Mark.setFrom([...marks,underlineType.create()])}
  const previous=marks.find(mark=>mark.type===type)?.attrs??{},attrs={...previous,...patch};
  // Preserve equivalent serialized colors instead of dirtying a no-op.
  if(patch.color&&previous.color){const before=document.createElement('span'),after=document.createElement('span');before.style.color=previous.color;after.style.color=patch.color;if(before.style.color&&before.style.color===after.style.color)attrs.color=previous.color}
  if(Object.keys(patch).length||fontStyle)marks=Mark.setFrom([...marks.filter(mark=>mark.type!==type),type.create(attrs)]);
  if(!canUseDocsEmphasis(editor,marks,parent))throw Error('This selection contains text that cannot accept these font settings.');
  if(Mark.sameSet(marks,node.marks))return;
  const from=Math.max(snapshot.selection.from,position),to=Math.min(snapshot.selection.to,position+node.nodeSize);
  for(const markType of [type,...(fontStyle?[editor.schema.marks.bold,editor.schema.marks.italic]:[]),...(strike!==undefined?[editor.schema.marks.strike]:[]),...(underline!==undefined?[editor.schema.marks.underline]:[]),...(superscript!==undefined||subscript!==undefined?[editor.schema.marks.superscript,editor.schema.marks.subscript]:[])])tr.removeMark(from,to,markType);
  for(const mark of marks)if(mark.type===type||fontStyle&&['bold','italic'].includes(mark.type.name)||strike!==undefined&&mark.type.name==='strike'||underline!==undefined&&mark.type.name==='underline'||(superscript!==undefined||subscript!==undefined)&&['superscript','subscript'].includes(mark.type.name))tr.addMark(from,to,mark);
 });
 if(!selected)throw Error('Select text before changing its font settings.');if(tr.doc.eq(editor.state.doc))return false;
 dispatchDocsAction(editor,tr);if(!editor.state.doc.eq(tr.doc))throw Error('The document refused those font settings. Reopen Font settings.');return true;
}
