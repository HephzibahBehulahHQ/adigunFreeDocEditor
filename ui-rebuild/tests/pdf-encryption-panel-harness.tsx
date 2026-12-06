import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PdfRibbon} from '../src/PdfRibbon';
import {PdfHistory} from '../src/pdf-history';
import {samplePdfSource,blankPdfSource} from '../src/pdf-samples';
const history=new PdfHistory(samplePdfSource,2);history.record(blankPdfSource,1);history.undo();
const view={page:2,zoom:75,rotation:90,thumbnails:true};
function Harness(){const [calls,setCalls]=useState(0),[source,setSource]=useState(samplePdfSource),[blocked,setBlocked]=useState(false);return <><header className="sample-titlebar">AdigunFreeDocEditor — Sample.pdf</header><button id="encryption-replace-source" hidden onClick={()=>setSource({...samplePdfSource})}>Replace source</button><button id="encryption-block" hidden onClick={()=>setBlocked(value=>!value)}>Toggle pending operation</button><PdfRibbon blocked={blocked} tab="Protect" source={source} view={view} onView={()=>setCalls(value=>value+1)} onOpen={()=>setCalls(value=>value+1)} onDownload={()=>setCalls(value=>value+1)} onPageTool={()=>setCalls(value=>value+1)} onReplaceSource={()=>setCalls(value=>value+1)}/><output id="encryption-source-snapshot" hidden>{JSON.stringify({source:history.source,page:history.page,undo:history.undoCount,redo:history.redoCount,retainedBytes:history.retainedBytes,view,dirty:false,savedSource:samplePdfSource,calls})}</output></>}
createRoot(document.getElementById('root')!).render(<Harness/>);
const style=document.createElement('style');style.textContent='*{box-sizing:border-box}body{margin:0;font:13px Arial,sans-serif;background:#e8e9ed;color:#242830}.sample-titlebar{padding:12px 18px;background:#dfe1e7}';document.head.appendChild(style);
