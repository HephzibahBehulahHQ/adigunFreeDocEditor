import type {Editor} from '@tiptap/core';
import {docsSelectionActions,canSelectDocs,selectDocsContent,type DocsSelectionAction} from './docs-selection';
export function DocsSelectControl({editor,ribbonChoices}:{editor:Editor|undefined;ribbonChoices?:readonly {id:string;label:string}[]}){
 return <select className="docs-select-control" data-doc-selection="docs-selection-menu" aria-label="Select" value="" disabled={!editor} onChange={event=>{if(editor){selectDocsContent(editor,event.target.value as DocsSelectionAction);editor.view.focus()}}}>
  <option value="" disabled>Select</option>{docsSelectionActions.map(([action,label])=><option key={action} value={action} data-ribbon-command={ribbonChoices?.find(choice=>choice.label===label)?.id} disabled={!editor||!canSelectDocs(editor,action)}>{label}</option>)}
 </select>;
}
