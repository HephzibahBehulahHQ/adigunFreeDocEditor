import {useId,useLayoutEffect,useRef,useState} from 'react';
import './pdf-encryption-options.css';
export const pdfPermissionDraftChoices=['Print','Copy','Notes','Insert and delete pages','Fill out forms and comments'] as const;
/** Inspection-only fields. Passwords stay in uncontrolled DOM inputs, never application state. */
export function PdfEncryptionOptions({scopeKey}:{scopeKey?:unknown}){
 const host=useRef<HTMLDivElement>(null),all=useRef<HTMLInputElement>(null),prefix=useId();
 const [openEnabled,setOpenEnabled]=useState(false),[editEnabled,setEditEnabled]=useState(false),[restrictions,setRestrictions]=useState<ReadonlySet<string>>(()=>new Set());
 const clear=(kind:'open'|'edit')=>host.current?.querySelectorAll<HTMLInputElement>(`[data-password-group="${kind}"]`).forEach(input=>{input.value=''});
 useLayoutEffect(()=>{setOpenEnabled(false);setEditEnabled(false);setRestrictions(new Set());const root=host.current;return()=>{root?.querySelectorAll<HTMLInputElement>('input[type="password"]').forEach(input=>{input.value=''})}},[scopeKey]);
 useLayoutEffect(()=>{if(all.current)all.current.indeterminate=restrictions.size>0&&restrictions.size<pdfPermissionDraftChoices.length},[restrictions]);
 function passwords(kind:'open'|'edit'){return <div className="pdf-encryption-passwords">{['Password','Confirm Password'].map((label,index)=><label htmlFor={`${prefix}-${kind}-${index}`} key={label}>{label}<input id={`${prefix}-${kind}-${index}`} type="password" autoComplete="off" spellCheck={false} autoCapitalize="none" data-password-group={kind} /></label>)}</div>}
 return <div ref={host} className="pdf-encryption-settings">
 <fieldset disabled={!openEnabled}><legend><label><input type="checkbox" checked={openEnabled} onChange={event=>{setOpenEnabled(event.target.checked);if(!event.target.checked)clear('open')}}/>Set the open password</label></legend>{passwords('open')}</fieldset>
 <fieldset disabled={!editEnabled}><legend><label><input type="checkbox" checked={editEnabled} onChange={event=>{setEditEnabled(event.target.checked);if(!event.target.checked){clear('edit');setRestrictions(new Set())}}}/>Set password of editing and extracting</label></legend>{passwords('edit')}
 <div className="pdf-encryption-permission-heading"><span>Encrypt the following functions</span><label><input ref={all} type="checkbox" checked={restrictions.size===pdfPermissionDraftChoices.length} onChange={event=>setRestrictions(new Set(event.target.checked?pdfPermissionDraftChoices:[]))}/>Select All</label></div>
 <div className="pdf-encryption-permissions">{pdfPermissionDraftChoices.map(label=><label key={label}><input type="checkbox" checked={restrictions.has(label)} onChange={event=>setRestrictions(previous=>{const next=new Set(previous);if(event.target.checked)next.add(label);else next.delete(label);return next})}/>{label}</label>)}</div>
 </fieldset>
 </div>
}
