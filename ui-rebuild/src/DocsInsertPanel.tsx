import {useEffect,useRef,useState} from 'react';
export function DocsInsertPanel({tool,onClose,onTable,onLink,bookmarks=[]}:{bookmarks?:readonly string[];tool:'Table'|'Link';onClose:()=>void;onTable:(r:number,c:number)=>void;onLink:(url:string,label:string)=>boolean}){
 const dialog=useRef<HTMLElement>(null),close=useRef(onClose);close.current=onClose;
 const [hover,setHover]=useState({rows:2,cols:3}),[url,setUrl]=useState(''),[label,setLabel]=useState(''),[error,setError]=useState(''),[destination,setDestination]=useState('address');
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null,host=dialog.current;
  host?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  const keyboard=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();close.current();return}
   if(event.key!=='Tab'||!host)return;
   const nodes=Array.from(host.querySelectorAll<HTMLElement>('button,input,select,textarea')).filter(node=>node.tabIndex>=0);
   const first=nodes[0],last=nodes[nodes.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
  };
  document.addEventListener('keydown',keyboard);
  return()=>{document.removeEventListener('keydown',keyboard);if(previous?.isConnected&&(document.activeElement===document.body||host?.contains(document.activeElement)))previous.focus()};
 },[tool]);
 return <div className="modal-backdrop" onClick={onClose}><section ref={dialog} className="detail-panel docs-insert-panel" role="dialog" aria-modal="true" aria-label={'Insert '+tool} onClick={e=>e.stopPropagation()}><button className="modal-close" aria-label="Close insert dialog" onClick={onClose}>×</button><h2>Insert {tool.toLowerCase()}</h2>{tool==='Table'?<><p>{hover.cols} columns × {hover.rows} rows</p><div className="table-size-grid">{Array.from({length:80},(_,i)=>{const r=Math.floor(i/10)+1,c=i%10+1;return <button key={i} aria-label={`Insert ${c} by ${r} table`} data-autofocus={i===0?true:undefined} tabIndex={r===hover.rows&&c===hover.cols?0:-1} onKeyDown={event=>{const movement:Record<string,[number,number]>={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};const move=movement[event.key];if(!move)return;event.preventDefault();const row=Math.max(1,Math.min(8,r+move[0])),col=Math.max(1,Math.min(10,c+move[1]));dialog.current?.querySelector<HTMLElement>(`[aria-label="Insert ${col} by ${row} table"]`)?.focus()}} className={r<=hover.rows&&c<=hover.cols?'selected':''} onMouseEnter={()=>setHover({rows:r,cols:c})} onFocus={()=>setHover({rows:r,cols:c})} onClick={()=>onTable(r,c)}/>})}</div><p className="muted">The first row contains editable column headings.</p></>:<form onSubmit={e=>{e.preventDefault();if(!onLink(destination==='address'?url:destination,label))setError('Enter a valid address or existing bookmark. A replacement must not include its own bookmark target.')}}><label>Link destination<select aria-label="Link destination" value={destination} onChange={event=>{setDestination(event.target.value);setError('')}}><option value="address">Web, email or telephone address</option>{bookmarks.map(name=><option key={name} value={'#'+name}>Bookmark: {name}</option>)}</select></label><label>Text to display<input value={label} onChange={e=>setLabel(e.target.value)} placeholder="Use selected text"/></label>{destination==='address'&&<label>Address<input data-autofocus type="text" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com" maxLength={8192} required/></label>}{error&&<p role="alert">{error}</p>}<button className="primary" type="submit">Insert link</button></form>}</section></div>;
}
