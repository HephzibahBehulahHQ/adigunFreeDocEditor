import {sheetBoundsLabel} from './sheets-limits.ts';
import {useEffect,useState} from 'react';
import {parseSheetRange,formatSheetRange,type SheetRange} from './sheets-selection';
export function SheetNameBox({range,onChange,onInvalid,onNavigate}:{range:SheetRange;onChange:(range:SheetRange)=>void;onInvalid:()=>void;onNavigate:()=>void}){
 const canonical=formatSheetRange(range),[draft,setDraft]=useState(canonical);
 useEffect(()=>setDraft(canonical),[canonical]);
 function commit(navigate=false){if(draft===canonical){if(navigate)onNavigate();return}const parsed=parseSheetRange(draft);if(parsed){onChange(parsed);setDraft(formatSheetRange(parsed));if(navigate)onNavigate()}else{setDraft(canonical);onInvalid()}}
 return <input aria-label="Name box" title={'Cell or range within '+sheetBoundsLabel+'. Press Enter to select.'} value={draft} onChange={event=>setDraft(event.target.value.toUpperCase())} onBlur={()=>commit()} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();commit(true)}if(event.key==='Escape'){event.preventDefault();setDraft(canonical)}}}/>;
}
