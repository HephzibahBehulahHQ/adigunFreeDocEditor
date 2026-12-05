import {useState} from 'react';
import type {FileDoc,Kind} from './model';
import {calculate} from './model';
import {getDocsSession,docsOutline,docsWordCount} from './docs-engine';
import './suite-copilot.css';
type Adapter={doc?:FileDoc;files:FileDoc[];create:(kind:Kind,title?:string)=>FileDoc;activate:(file:FileDoc)=>void;save:()=>boolean;setCell:(key:string,value:string)=>void;addSlide:(title:string,subtitle:string)=>boolean};
export function runSuiteRequest(request:string,a:Adapter):string{
 const query=request.trim(),doc=a.doc;
 const fresh=/^(?:new|create) (document|spreadsheet|presentation)(?: (?:called|named) (.+))?$/i.exec(query);
 if(fresh){const title=fresh[2]?.trim();if(title&&(title.length>80||/[\/\\\x00-\x1f]/.test(title)))throw Error('Use a short document name without path separators.');const kinds:Record<string,Kind>={document:'docs',spreadsheet:'sheets',presentation:'slides'};const file=a.create(kinds[fresh[1].toLowerCase()],title);return 'Created '+file.name+' in its own tab. Other tabs remain open.';}
 const target=/^open (.+)$/i.exec(query);if(target){const matches=a.files.filter(f=>f.name.toLowerCase()===target[1].toLowerCase());if(matches.length!==1)return 'Choose one exact existing document name.';a.activate(matches[0]);return 'Opened '+matches[0].name+'.';}
 if(/^(?:summary|summarize document)$/i.test(query)){if(!doc)return 'Home · '+a.files.length+' local documents. Create or open a document to work with it.';if(doc.kind==='docs'){const e=getDocsSession(doc.id);return doc.name+' · '+(e?docsWordCount(e):0)+' words. '+(e?docsOutline(e).map(h=>h.title).join(' · '):'');}if(doc.kind==='sheets')return doc.name+' · '+Object.keys(doc.cells).length+' populated cells.';if(doc.kind==='slides')return doc.name+' · '+doc.slides.length+' slides: '+doc.slides.map(s=>s.title||'Untitled').join(' · ');return doc.name+' · '+doc.kind+' workspace.';}
 if(/^save local$/i.test(query))return a.save()?'Saved the native files in this browser.':'Browser storage could not save; use Save As to preserve a native copy.';
 const paragraph=/^insert paragraph ([\s\S]+)$/i.exec(query);
 if(paragraph){if(doc?.kind!=='docs')throw Error('Open a Docs document first.');const e=getDocsSession(doc.id);if(!e)throw Error('The native document editor is still loading.');return e.chain().focus().insertContentAt(e.state.doc.content.size,{type:'paragraph',content:[{type:'text',text:paragraph[1]}]}).run()?'Inserted a paragraph through the native editor. Undo remains available.':'No paragraph was inserted.';}
 if(/^undo$/i.test(query)){if(doc?.kind!=='docs')return 'Use the active module’s native Undo control.';return getDocsSession(doc.id)?.commands.undo()?'Restored the native document undo state.':'There is no document undo step.';}
 const cell=/^set ([a-z]+[1-9][0-9]*)\s*=\s*([\s\S]*)$/i.exec(query);
 if(cell){if(doc?.kind!=='sheets')throw Error('Open a spreadsheet first.');a.setCell(cell[1].toUpperCase(),cell[2]);return 'Set '+cell[1].toUpperCase()+' in the active sheet using native cell history.';}
 const read=/^read ([a-z]+[1-9][0-9]*)$/i.exec(query);if(read){if(doc?.kind!=='sheets')throw Error('Open a spreadsheet first.');const key=read[1].toUpperCase(),raw=doc.cells[key]??'';return key+': '+raw+' → '+String(calculate(raw,doc.cells,new Set([key])));}
 const slide=/^add slide (.+?)(?:\s*\|\s*(.*))?$/i.exec(query);if(slide){if(doc?.kind!=='slides')throw Error('Open a presentation first.');return a.addSlide(slide[1],slide[2]||'')?'Added an editable native slide. Slide history is preserved.':'No slide was added.';}
 return 'Try new document named Notes, insert paragraph Hello, summary, new spreadsheet, set A1 = 12, read A1, new presentation, add slide Title | Subtitle, or save local. Cloud generation and unsupported file conversions are not performed by this local copilot.';
}
export function SuiteCopilot({open,onOpen,run}:{open:boolean;onOpen:(open:boolean)=>void;run:(request:string)=>string}){
 const [query,setQuery]=useState(''),[answer,setAnswer]=useState('');
 return <aside className="suite-copilot"><button type="button" className="suite-copilot-launch" aria-label="Open Adigun BOT" aria-expanded={open} onClick={()=>onOpen(!open)}>Adigun BOT</button>{open&&<section aria-label="AdigunFreeDocEditor copilot"><header><strong>Adigun BOT · Local workspace</strong><button type="button" onClick={()=>onOpen(false)}>Close</button></header><p>Create and edit native documents, sheets and slides here. Requests stay in this browser.</p><form onSubmit={event=>{event.preventDefault();try{setAnswer(run(query));}catch(error){setAnswer(error instanceof Error?error.message:'The workspace action could not complete.');}}}><label>Workspace request<input aria-label="Suite copilot request" placeholder="new document named Notes · insert paragraph Hello · summary" value={query} onChange={event=>setQuery(event.target.value)} maxLength={5000}/></label><button type="submit">Ask</button></form><output aria-live="polite">{answer}</output><p>Try: new spreadsheet · set A1 = 12 · read A1 · new presentation · add slide Title | Subtitle · save local.</p></section>}</aside>;
}
