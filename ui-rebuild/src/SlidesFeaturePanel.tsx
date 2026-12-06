import {useState} from 'react';
import type {SlidesRibbonItem} from './slides-ribbon-catalog';
import './slides-feature-panel.css';
/** Inspectable interface scaffolding, never a document transaction. */
export function SlidesFeatureOptions({item,context}:{context?:string;item:Pick<SlidesRibbonItem,'id'|'label'>}){
 const[rows,setRows]=useState(3),[columns,setColumns]=useState(3);
 const table=item.id==='slides.insert.table.insert-table',spacing=item.id.startsWith('slides.home.line-spacing')||item.id==='slides.home.paragraph.dialog',font=item.id==='slides.home.font.dialog';
 return <div className="slides-feature-options">
  {context&&/^(Select|Finish) /.test(context)&&<p>{context}</p>}
  {font&&<><h3>Font</h3><label>Font family<input aria-label="Font family" defaultValue="Calibri"/></label><label>Font size<input aria-label="Font size" type="number" min="1" defaultValue="18"/></label><h3>Character Spacing</h3><label>Spacing<select aria-label="Character spacing" defaultValue="Normal"><option>Normal</option><option>Expanded</option><option>Condensed</option></select></label><label>By (pt)<input aria-label="Character spacing amount" type="number" min="0" defaultValue="0"/></label><button disabled>Apply font settings</button></>}
  {table&&<><h3>Table size</h3><div className="slides-table-size" role="group" aria-label="Table size gallery">{Array.from({length:100},(_,index)=>{const row=Math.floor(index/10)+1,column=index%10+1;return <button key={index} aria-label={`${column} columns by ${row} rows`} aria-pressed={row<=rows&&column<=columns} onClick={()=>{setRows(row);setColumns(column)}}/>})}</div><p>{columns} columns × {rows} rows</p><label>Number of columns<input aria-label="Number of columns" type="number" min="1" max="100" value={columns} onChange={event=>setColumns(Math.max(1,Math.min(100,Number(event.target.value)||1)))}/></label><label>Number of rows<input aria-label="Number of rows" type="number" min="1" max="100" value={rows} onChange={event=>setRows(Math.max(1,Math.min(100,Number(event.target.value)||1)))}/></label><button disabled>Insert Table</button></>}
  {spacing&&<><h3>Indents and Spacing</h3><label>Line spacing<select aria-label="Line spacing" defaultValue="Single"><option>Single</option><option>1.5 lines</option><option>Double</option><option>Exactly</option><option>Multiple</option></select></label><label>At<input aria-label="Line spacing amount" type="number" min="0" defaultValue="1"/></label><label>Before<input aria-label="Paragraph spacing before" type="number" min="0" defaultValue="0"/></label><label>After<input aria-label="Paragraph spacing after" type="number" min="0" defaultValue="0"/></label><button disabled>Apply spacing</button></>}
 </div>;
}
