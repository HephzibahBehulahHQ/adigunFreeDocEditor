import {useState} from 'react';
import type {Editor} from '@tiptap/core';
import {borderStyles,readDocsBorders,setDocsBorders,type BorderAction} from './docs-borders';
export function DocsBordersControl({editor}:{editor:Editor|undefined}){
 const[width,setWidth]=useState('1'),[style,setStyle]=useState('solid'),[colour,setColour]=useState('#000000'),[error,setError]=useState('');const current=editor?readDocsBorders(editor):{enabled:false,summary:'None'};
 function apply(action:BorderAction){if(editor){setError(setDocsBorders(editor,action,Number(width),style,colour)?'':'Invalid border settings.');editor.view.focus()}}
 return <div className="docs-borders-control" data-paragraph-borders="docs-paragraph-borders">
  <div><select aria-label="Borders" value="" disabled={!current.enabled} onChange={event=>apply(event.target.value as BorderAction)}><option value="" disabled>Borders</option>{['all','none','top','bottom','left','right'].map(action=><option key={action} value={action}>{action==='all'?'All Borders':action==='none'?'No Borders':action[0].toUpperCase()+action.slice(1)+' Border'}</option>)}</select><small aria-label="Current paragraph borders">{current.summary}</small></div>
  <div><input aria-label="New border width in points" title="Width for the next border, 0.25–12 pt" type="number" min="0.25" max="12" step="0.25" disabled={!current.enabled} value={width} onChange={event=>setWidth(event.target.value)}/><select aria-label="New border style" disabled={!current.enabled} value={style} onChange={event=>setStyle(event.target.value)}>{borderStyles.map(value=><option key={value}>{value}</option>)}</select><input aria-label="New border colour" title="CSS colour for the next border" disabled={!current.enabled} value={colour} onChange={event=>setColour(event.target.value)}/></div>
  {error&&<span role="alert">{error}</span>}
 </div>;
}
