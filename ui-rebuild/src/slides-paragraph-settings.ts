import type {Editor} from '@tiptap/core';
import {captureSlideTextSettings,type SlideFontSettingsBinding} from './slides-font-settings.ts';
export const slideParagraphAlignments=['left','center','right','justify'] as const;
export type SlideParagraphAlignment=typeof slideParagraphAlignments[number];
export function readSlideParagraphAlignment(editor:Editor):SlideParagraphAlignment|null{
 const values=new Set<string>();const {from,to}=editor.state.selection;
 editor.state.doc.nodesBetween(from,to,(node,pos)=>{if(node.type.name!=='paragraph')return;const dom=editor.view.nodeDOM(pos),element=dom instanceof HTMLElement?dom:editor.view.dom,css=window.getComputedStyle(element);let align=String(node.attrs.textAlign||css.textAlign||'');if(align==='start')align=css.direction==='rtl'?'right':'left';if(align==='end')align=css.direction==='rtl'?'left':'right';values.add(align)});
 const value=values.size===1?[...values][0]:null;return slideParagraphAlignments.includes(value as SlideParagraphAlignment)?value as SlideParagraphAlignment:null;
}
export function applySlideParagraphAlignment(editor:Editor,alignment:string){
 if(editor.isDestroyed||!editor.isEditable||editor.state.selection.empty||!editor.state.doc.textBetween(editor.state.selection.from,editor.state.selection.to,'','').length||!slideParagraphAlignments.includes(alignment as SlideParagraphAlignment)||readSlideParagraphAlignment(editor)===alignment)return false;
 const before=editor.state.doc;return editor.chain().setTextAlign(alignment).run()&&!before.eq(editor.state.doc);
}
export function captureSlideParagraphSettings(editor:Editor,binding:SlideFontSettingsBinding){return {...captureSlideTextSettings(editor,binding),alignment:readSlideParagraphAlignment(editor)}}
