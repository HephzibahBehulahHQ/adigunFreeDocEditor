import type {Editor} from '@tiptap/core';
import {Fragment} from '@tiptap/pm/model';
import {AllSelection,TextSelection,type Transaction} from '@tiptap/pm/state';
import {dispatchDocsAction} from './docs-history.ts';
export type DocsBreakKind='page'|'line';
export const docsBreakCommands:Readonly<Record<string,DocsBreakKind>>=Object.freeze({
 'docs.insert.breaks.page-break':'page','docs.insert.breaks.line-break':'line',
 'docs.page-layout.breaks.page-break':'page','docs.page-layout.breaks.line-break':'line',
});
function prepareDocsBreak(editor:Editor,kind:DocsBreakKind):Transaction|undefined{
 if(editor.isDestroyed||!editor.isEditable||(!(editor.state.selection instanceof TextSelection)&&!(editor.state.selection instanceof AllSelection))||!['page','line'].includes(kind))return;
 const {selection}=editor.state;
 // A Line Break must insert an inline hard break, not use exitCode's different
 // code-block behavior. Other contexts retain the existing schema's commands.
 if(kind==='line'&&selection instanceof TextSelection&&!selection.$from.parent.type.contentMatch.matchType(editor.schema.nodes.hardBreak))return;
 let transaction:Transaction|undefined;
 // Tiptap's locked command manager honors preventDispatch. Build using exactly
 // its existing insertContent/setHardBreak semantics, then dispatch once with a
 // discrete history boundary only after guards and actual changes are verified.
 let chain=editor.chain().command(({tr})=>{transaction=tr;tr.setMeta('preventDispatch',true);return true});
 chain=kind==='page'?chain.insertContent([{type:'pageBreak'},{type:'paragraph'}]):chain.setHardBreak();
 if(!chain.run()||!transaction||transaction.doc.eq(editor.state.doc))return;
 transaction.setMeta('preventDispatch',false);return transaction;
}
export function canInsertDocsBreak(editor:Editor|undefined,kind:DocsBreakKind){return !!editor&&!!prepareDocsBreak(editor,kind)}
/** No asynchronous or saved draft: the active editor/selection/access is checked
 * again after constructing the existing command's real transaction. */
export function insertDocsBreak(editor:Editor|undefined,kind:DocsBreakKind,allowed:()=>boolean=()=>true):boolean{
 if(!editor||editor.isDestroyed||!editor.isEditable||!allowed())return false;
 const before=editor.state,transaction=prepareDocsBreak(editor,kind);
 if(!transaction||!allowed()||editor.isDestroyed||!editor.isEditable||editor.state!==before)return false;
 let applied=false;const track=({transaction:received}:{transaction:Transaction})=>{if(received===transaction)applied=true};
 editor.on('transaction',track);try{dispatchDocsAction(editor,transaction)}finally{editor.off('transaction',track)}
 if(!applied)return false;if(editor.state.doc.eq(transaction.doc))return true;
 // The existing DocsTrailingParagraph plugin appends an empty caret paragraph
 // after a changed document ending in a list/table. Accept that exact normalization.
 if(!['paragraph','heading','codeBlock'].includes(transaction.doc.lastChild?.type.name??'')){const expected=transaction.doc.copy(transaction.doc.content.append(Fragment.from(editor.schema.nodes.paragraph.create())));return editor.state.doc.eq(expected)}
 return false;
}
