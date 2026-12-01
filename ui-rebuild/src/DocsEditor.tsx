import type {DocsPageLayout} from './docs-page-layout';
import {useEffect,useRef} from 'react';
import {ensureDocsSession,setDocsChangeHandler,type docsOutline} from './docs-engine';

type Heading=ReturnType<typeof docsOutline>[number];
export function DocsEditor({id,html,pageLayout,onChange,onState}:{id:string;html:string;pageLayout?:DocsPageLayout;onChange:(html:string,pageLayout?:DocsPageLayout)=>void;onState:()=>void}){
 const host=useRef<HTMLDivElement>(null);
 const change=useRef(onChange),state=useRef(onState);change.current=onChange;state.current=onState;
 useEffect(()=>{
  const editor=ensureDocsSession(id,html,pageLayout);
  host.current?.appendChild(editor.view.dom);
  setDocsChangeHandler(id,(html,layout)=>change.current(html,layout));
  const selection=()=>state.current();
  editor.on('transaction',selection);state.current();
  return()=>{editor.off('transaction',selection)};
 },[id]);
 return <div ref={host} className="structured-editor-host"/>;
}
export function DocsOutline({headings,onSelect}:{headings:Heading[];onSelect:(position:number)=>void}){
 return <>{headings.length?headings.map((h,i)=><button key={i} style={{paddingLeft:8+(h.level-1)*12}} onClick={()=>onSelect(h.position)}>{h.title||'Untitled heading'}</button>):<span className="outline-empty">Apply a heading style to add an outline entry.</span>}</>;
}
