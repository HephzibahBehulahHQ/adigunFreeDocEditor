import type {Editor} from '@tiptap/core';
import {docsCaseModes,canChangeDocsCase,changeDocsCase,type DocsCaseMode} from './docs-case';
export function DocsCaseControl({editor,ribbonChoices}:{editor:Editor|undefined;ribbonChoices?:readonly {id:string;label:string}[]}){
 return <select className="docs-case-control" data-change-case="docs-change-case" aria-label="Change Case" title="Change Case — select text first" value="" disabled={!editor||!canChangeDocsCase(editor)} onChange={event=>{if(editor){changeDocsCase(editor,event.target.value as DocsCaseMode);editor.view.focus()}}}>
  <option value="" disabled>Aa</option>{docsCaseModes.map(([mode,label])=><option key={mode} value={mode} data-ribbon-command={ribbonChoices?.find(choice=>choice.label===label)?.id}>{label}</option>)}
 </select>;
}
