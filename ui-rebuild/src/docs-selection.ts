import type {Editor} from '@tiptap/core';
import {AllSelection,TextSelection,Selection} from '@tiptap/pm/state';
import {CellSelection,TableMap} from '@tiptap/pm/tables';
export const docsSelectionActions=[['all','Select All'],['paragraph','Select Current Paragraph'],['table','Select Current Table'],['clear','Clear Selection']] as const;
export type DocsSelectionAction=typeof docsSelectionActions[number][0];
function tableRange(editor:Editor){
 const {$from}=editor.state.selection;
 for(let depth=$from.depth;depth>0;depth--){const table=$from.node(depth);if(table.type.spec.tableRole==='table'){
  const map=TableMap.get(table),start=$from.start(depth);return {first:start+map.map[0],last:start+map.map[map.map.length-1]};
 }}return null;
}
export function canSelectDocs(editor:Editor,action:DocsSelectionAction){
 if(editor.isDestroyed)return false;
 const selection=editor.state.selection;
 if(action==='all')return true;
 if(action==='paragraph')return selection instanceof TextSelection&&selection.$from.parent.isTextblock;
 if(action==='table')return !!tableRange(editor);
 if(action==='clear')return !selection.empty&&Selection.near(editor.state.doc.resolve(selection.to),-1).empty;
 return false;
}
export function selectDocsContent(editor:Editor,action:DocsSelectionAction){
 if(!canSelectDocs(editor,action))return false;
 const {doc,selection}=editor.state;let target:Selection;
 if(action==='all')target=new AllSelection(doc);
 else if(action==='paragraph')target=TextSelection.create(doc,selection.$from.start(),selection.$from.end());
 else if(action==='table'){const range=tableRange(editor)!;target=CellSelection.create(doc,range.first,range.last)}
 else target=Selection.near(doc.resolve(selection.to),-1);
 editor.view.dispatch(editor.state.tr.setSelection(target).setMeta('addToHistory',false).scrollIntoView());return true;
}
