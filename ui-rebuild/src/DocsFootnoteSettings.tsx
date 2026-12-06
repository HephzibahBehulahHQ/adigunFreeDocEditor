import {useId,useState} from 'react';
import './docs-footnote-settings.css';
type NoteKind='footnote'|'endnote';
type NoteDraft={location:string;format:string;customMark:string;start:string;numbering:string;scope:string};
const formats=['1, 2, 3, ...','a, b, c, ...','i, ii, iii, ...'];
/** Source-confirmed settings fields only; no document footnote/field engine is dispatched. */
export function DocsFootnoteSettings(){
 const uid=useId(),[kind,setKind]=useState<NoteKind>('footnote');
 const[drafts,setDrafts]=useState<Record<NoteKind,NoteDraft>>(()=>({footnote:{location:'Bottom of page',format:formats[0],customMark:'',start:'1',numbering:'Continuous',scope:'Whole document'},endnote:{location:'End of document',format:formats[2],customMark:'',start:'1',numbering:'Continuous',scope:'Whole document'}}));
 const current=drafts[kind];
 const update=(key:keyof NoteDraft,value:string)=>setDrafts(old=>({...old,[kind]:{...old[kind],[key]:value}}));
 const cancel=()=>document.getElementById(uid)?.closest('[role=dialog]')?.querySelector<HTMLButtonElement>('[aria-label="Close feature panel"]')?.click();
 return <div id={uid} className="docs-footnote-settings" data-docs-footnotes="settings-drafts">
  <fieldset><legend>Location</legend>
   <div className="docs-note-location"><label><input type="radio" name={uid+'-kind'} checked={kind==='footnote'} onChange={()=>setKind('footnote')}/>Footnotes</label><select aria-label="Footnote location" disabled={kind!=='footnote'} value={drafts.footnote.location} onChange={event=>update('location',event.target.value)}><option>Bottom of page</option><option>Below text</option></select>
   <label><input type="radio" name={uid+'-kind'} checked={kind==='endnote'} onChange={()=>setKind('endnote')}/>Endnotes</label><select aria-label="Endnote location" disabled={kind!=='endnote'} value={drafts.endnote.location} onChange={event=>update('location',event.target.value)}><option>End of document</option></select></div>
   <button type="button" className="docs-note-convert" disabled>Convert...</button>
  </fieldset>
  <fieldset><legend>Format</legend><div className="docs-note-fields">
   <label htmlFor={uid+'-format'}>Number format</label><select id={uid+'-format'} value={current.format} onChange={event=>update('format',event.target.value)}>{formats.map(format=><option key={format}>{format}</option>)}</select>
   <label htmlFor={uid+'-mark'}>Custom mark</label><div className="docs-note-custom"><input id={uid+'-mark'} value={current.customMark} onChange={event=>update('customMark',event.target.value)}/><button type="button" disabled>Symbol...</button></div>
   <label htmlFor={uid+'-start'}>Start at</label><input id={uid+'-start'} type="number" min="1" step="1" value={current.start} onChange={event=>update('start',event.target.value)}/>
   <label htmlFor={uid+'-numbering'}>Numbering</label><select id={uid+'-numbering'} value={current.numbering} onChange={event=>update('numbering',event.target.value)}><option>Continuous</option><option>Restart each section</option>{kind==='footnote'&&<option>Restart each page</option>}</select>
  </div></fieldset>
  <fieldset><legend>Apply Changes</legend><div className="docs-note-fields"><label htmlFor={uid+'-scope'}>Apply changes to</label><select id={uid+'-scope'} value={current.scope} onChange={event=>update('scope',event.target.value)}><option>Whole document</option><option>This section</option></select></div></fieldset>
  <div className="docs-note-actions"><button type="button" disabled>Insert</button><button type="button" onClick={cancel}>Cancel</button></div>
 </div>;
}
