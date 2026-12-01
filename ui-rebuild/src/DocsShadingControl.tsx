import {useEffect,useState} from 'react';
import type {Editor} from '@tiptap/core';
import {readDocsShading,setDocsShading,shadingPalette,validShadingColour} from './docs-shading';
export function DocsShadingControl({editor}:{editor:Editor|undefined}){
 const selection=editor?readDocsShading(editor):{enabled:false,colour:undefined};const[draft,setDraft]=useState(''),[error,setError]=useState('');
 const value=selection.colour===undefined?'mixed':selection.colour??'none',palette=shadingPalette.map(([colour,label])=>[validShadingColour(colour)!,label]);
 useEffect(()=>{setDraft(selection.colour??'');setError('')},[editor,selection.colour]);
 return <form className="docs-shading-control" data-paragraph-shading="docs-paragraph-shading" onSubmit={event=>{event.preventDefault();if(editor&&!setDocsShading(editor,draft))setError('Invalid CSS colour.');else{setError('');editor?.view.focus()}}}>
  <label><span>Shading</span><select aria-label="Paragraph Shading" disabled={!selection.enabled} value={value} onChange={event=>{if(editor)setDocsShading(editor,event.target.value==='none'?null:event.target.value)}}>
   {value==='mixed'&&<option value="mixed" disabled>Mixed</option>}<option value="none">No colour</option>{palette.map(([colour,label])=><option key={colour} value={colour}>{label}</option>)}{selection.colour&&!palette.some(([colour])=>colour===selection.colour)&&<option value={selection.colour}>Custom: {selection.colour}</option>}
  </select></label>
  <div><input aria-label="Custom paragraph shading" title="Use a CSS colour, such as #fff2cc or lightblue" aria-invalid={!!error} disabled={!selection.enabled} value={draft} placeholder={value==='mixed'?'Mixed':'CSS colour'} onChange={event=>setDraft(event.target.value)}/><button type="submit" disabled={!selection.enabled}>Apply</button><span className="shading-swatch" aria-label={'Current shading: '+value} style={{background:selection.colour??'transparent'}}/></div>
  {error&&<span role="alert">{error}</span>}
 </form>;
}
