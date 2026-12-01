import type {Editor} from '@tiptap/core';
import type {Transaction} from '@tiptap/pm/state';
import {closeHistory} from '@tiptap/pm/history';
/** Isolate a discrete ribbon action from typing on either side. Metadata-only
 * boundaries neither dirty the document nor add their own undo entries. */
export function dispatchDocsAction(editor:Editor,tr:Transaction){
 editor.view.dispatch(closeHistory(tr));editor.view.dispatch(closeHistory(editor.state.tr));
}
export function runDocsAction(editor:Editor,action:()=>boolean){
 editor.view.dispatch(closeHistory(editor.state.tr));
 try{return action()}finally{if(!editor.isDestroyed)editor.view.dispatch(closeHistory(editor.state.tr))}
}
