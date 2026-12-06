import {SlidesShowSetupBody} from './SlidesShowSetupBody';
import {SlidesPageSetupBody} from './SlidesPageSetupBody';
import {SlidesTextSettingsBody} from './SlidesTextSettingsBody';
import {useState} from 'react';
import type {SlidesRibbonItem} from './slides-ribbon-catalog';
import './slides-feature-panel.css';
/** Inspectable interface scaffolding, never a document transaction. */
export function SlidesFeatureOptions({item,context}:{context?:string;item:Pick<SlidesRibbonItem,'id'|'label'>}){
 const[rows,setRows]=useState(3),[columns,setColumns]=useState(3);
 const table=item.id==='slides.insert.table.insert-table',spacing=item.id.startsWith('slides.home.line-spacing')||item.id==='slides.home.paragraph.dialog',font=item.id==='slides.home.font.dialog';
 return <div className="slides-feature-options">
  {context&&/^(Select|Finish) /.test(context)&&<p>{context}</p>}
  {(item.id==='slides.design.page-setup'||item.id.startsWith('slides.design.slide-size.'))&&<SlidesPageSetupBody commandId={item.id}/>}
  {item.id==='slides.slide-show.set-up-slide-show'&&<SlidesShowSetupBody/>}
  {font&&<SlidesTextSettingsBody kind="font"/>}
  {table&&<><h3>Table size</h3><div className="slides-table-size" role="group" aria-label="Table size gallery">{Array.from({length:100},(_,index)=>{const row=Math.floor(index/10)+1,column=index%10+1;return <button key={index} aria-label={`${column} columns by ${row} rows`} aria-pressed={row<=rows&&column<=columns} onClick={()=>{setRows(row);setColumns(column)}}/>})}</div><p>{columns} columns × {rows} rows</p><label>Number of columns<input aria-label="Number of columns" type="number" min="1" max="100" value={columns} onChange={event=>setColumns(Math.max(1,Math.min(100,Number(event.target.value)||1)))}/></label><label>Number of rows<input aria-label="Number of rows" type="number" min="1" max="100" value={rows} onChange={event=>setRows(Math.max(1,Math.min(100,Number(event.target.value)||1)))}/></label><button disabled>Insert Table</button></>}
  {spacing&&<SlidesTextSettingsBody kind="paragraph"/>}
 </div>;
}
