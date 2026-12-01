import {useEffect,useRef} from 'react';
export function WorkspaceCloseDialog({name,saved,onCancel,onDiscard,onSave}:{name:string;saved:boolean;onCancel:()=>void;onDiscard:()=>void;onSave:()=>void}){
 const dialog=useRef<HTMLDivElement>(null),cancel=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;cancel.current?.focus();return()=>{if(previous?.isConnected)previous.focus()}},[]);
 return <div className="modal-backdrop"><div ref={dialog} className="workspace-close-dialog" role="dialog" aria-modal="true" aria-labelledby="close-document-title" aria-describedby="close-document-description" data-workspace-close="workspace-unsaved-close" onKeyDown={event=>{
  if(event.key==='Escape'){event.preventDefault();onCancel()}
  if(event.key==='Tab'){const buttons=[...dialog.current!.querySelectorAll<HTMLButtonElement>('button')],first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}
 }}><h2 id="close-document-title">Save changes to {name}?</h2><p id="close-document-description">{saved?'Discard restores the last saved browser copy.':'Discard removes this unsaved project from this workspace. Your original files are not changed.'} Saving stores the workspace in this browser.</p><div className="close-dialog-actions"><button onClick={onDiscard}>Discard changes</button><button ref={cancel} onClick={onCancel}>Cancel</button><button className="primary" onClick={onSave}>Save and close</button></div></div></div>;
}
