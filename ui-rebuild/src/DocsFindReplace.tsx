import {useEffect,useRef,useState} from 'react';
import type {Editor} from '@tiptap/core';
import {Search,X,ChevronUp,ChevronDown} from 'lucide-react';
import {findDocsMatches,replaceDocsText,selectDocsMatch,updateDocsSearch} from './docs-search';
export function DocsFindReplace({editor,onClose}:{editor:Editor;onClose:()=>void}){
 const[query,setQuery]=useState(''),[replacement,setReplacement]=useState(''),[matchCase,setMatchCase]=useState(false),[wholeWord,setWholeWord]=useState(false),[message,setMessage]=useState('');const[,refresh]=useState(0),input=useRef<HTMLInputElement>(null);
 const options={matchCase,wholeWord},matches=findDocsMatches(editor,query,options),current=matches.findIndex(match=>match.from===editor.state.selection.from&&match.to===editor.state.selection.to);
 useEffect(()=>{input.current?.focus();const changed=()=>refresh(version=>version+1);editor.on('transaction',changed);return()=>{editor.off('transaction',changed);updateDocsSearch(editor,'')}},[editor]);
 useEffect(()=>{setMessage('');updateDocsSearch(editor,query,{matchCase,wholeWord})},[editor,query,matchCase,wholeWord]);
 function navigate(direction:number){if(!matches.length)return;let index=current<0?(direction>0?matches.findIndex(match=>match.from>=editor.state.selection.to):matches.reduce((last,match,index)=>match.to<=editor.state.selection.from?index:last,-1)):current+direction;if(index<0)index=direction>0?0:matches.length-1;index=(index+matches.length)%matches.length;selectDocsMatch(editor,matches[index])}
 return <aside className="docs-find-replace" data-find-replace="docs-find-replace" aria-label="Find and Replace" onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();onClose();editor.view.focus()}}}>
  <header><strong>Find & Replace</strong><button aria-label="Close Find and Replace" onClick={()=>{onClose();editor.view.focus()}}><X size={15}/></button></header>
  <label>Find<input ref={input} aria-label="Find text" value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();navigate(event.shiftKey?-1:1)}}}/></label>
  <div className="find-options"><label><input type="checkbox" checked={matchCase} onChange={event=>setMatchCase(event.target.checked)}/>Match case</label><label><input type="checkbox" checked={wholeWord} onChange={event=>setWholeWord(event.target.checked)}/>Whole word</label></div>
  <div className="find-navigation"><span role="status">{query?(current<0?matches.length+' matches':`${current+1} of ${matches.length}`):'Enter text to search'}</span><button aria-label="Previous match" disabled={!matches.length} onClick={()=>navigate(-1)}><ChevronUp size={16}/></button><button aria-label="Next match" disabled={!matches.length} onClick={()=>navigate(1)}><ChevronDown size={16}/></button></div>
  <label>Replace with<input aria-label="Replacement text" value={replacement} onChange={event=>setReplacement(event.target.value)}/></label>
  <div className="replace-actions"><button disabled={!editor.isEditable||!matches.length} onClick={()=>{const target=current<0?(matches.find(match=>match.from>=editor.state.selection.from)??matches[0]):matches[current];const count=replaceDocsText(editor,query,replacement,options,target);setMessage(`Replaced ${count} match`);}}>Replace</button><button disabled={!editor.isEditable||!matches.length} onClick={()=>{const count=replaceDocsText(editor,query,replacement,options);setMessage(`Replaced ${count} matches`)}}>Replace All</button></div>
  {message&&<p role="status">{message}</p>}
  <div className="find-results">{matches.slice(0,100).map((match,index)=><button key={match.from} aria-label={'Search result '+(index+1)} className={index===current?'selected':''} onClick={()=>selectDocsMatch(editor,match)}><Search size={12}/><span>{index+1}. {match.text}</span></button>)}{matches.length>100&&<small>Showing the first 100 results; navigation includes all matches.</small>}</div>
 </aside>;
}
