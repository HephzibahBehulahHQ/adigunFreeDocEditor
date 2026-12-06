import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PdfFormEditingEntry,PdfFormEditingRibbon} from '../src/PdfFormEditingRibbon';
import {pdfRibbonTabs} from '../src/pdf-ribbon-catalog';
import {PdfHistory} from '../src/pdf-history';
import {samplePdfSource,blankPdfSource} from '../src/pdf-samples';
import {pdfFormContextLabel} from '../src/pdf-form-context-catalog';
const history=new PdfHistory(samplePdfSource,2);history.record(blankPdfSource,1);history.undo();
const view={page:2,zoom:75,rotation:90};
function Harness(){const [active,setActive]=useState(false),[tab,setTab]=useState('Fill & Sign'),[exitCount,setExitCount]=useState(0),[panCount,setPanCount]=useState(0),[blocked,setBlocked]=useState(false);const tabs=pdfRibbonTabs.map(item=>item.label);if(active)tabs.splice(tabs.indexOf('Adigun AI'),0,pdfFormContextLabel);return <>
 <header>AdigunFreeDocEditor — Sample.pdf</header><nav aria-label="PDF top tabs">{tabs.map(label=><button type="button" key={label} aria-current={tab===label?'page':undefined} onClick={()=>setTab(label)}>{label}</button>)}</nav>
 {active&&tab===pdfFormContextLabel?<PdfFormEditingRibbon blocked={blocked} onPan={()=>setPanCount(count=>count+1)} onExit={()=>{setActive(false);setTab('Fill & Sign');setExitCount(count=>count+1)}}/>:<PdfFormEditingEntry disabled={blocked} onActivate={()=>{setActive(true);setTab(pdfFormContextLabel)}}/>}
 <section className="sample-document" aria-label="Sample PDF"><h1>Sample.pdf</h1><p>Page 2 of 3</p></section>
 <label><input type="checkbox" aria-label="Pending PDF operation" checked={blocked} onChange={event=>setBlocked(event.target.checked)}/>Pending PDF operation</label>
 <output id="form-context-callbacks">{JSON.stringify({exitCount,panCount})}</output>
 <output id="form-context-snapshot" hidden>{JSON.stringify({source:history.source,page:history.page,undo:history.undoCount,redo:history.redoCount,retainedBytes:history.retainedBytes,view,dirty:false,savedSource:samplePdfSource})}</output>
 </>}
createRoot(document.getElementById('root')!).render(<Harness/>);
const style=document.createElement('style');style.textContent='*{box-sizing:border-box}body{margin:0;font:13px Arial,sans-serif;background:#e8e9ed;color:#242830}header{padding:12px 18px;background:#dfe1e7}nav{display:flex;gap:4px;padding:4px 12px;background:#eef0f4;overflow:auto}nav button{padding:10px 12px;background:none;border:0;white-space:nowrap}nav button[aria-current]{color:#ce242d;border-bottom:2px solid #ce242d}.sample-document{margin:24px;padding:24px;background:white;min-height:180px}#form-context-callbacks{display:block;margin:12px}';document.head.appendChild(style);
