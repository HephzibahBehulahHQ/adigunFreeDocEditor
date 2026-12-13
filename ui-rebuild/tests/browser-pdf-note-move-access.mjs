import {spawn} from 'node:child_process';
import {stripVTControlCharacters} from 'node:util';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync,unlinkSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {samplePdf} from '../src/pdf-engine.ts';
import {addPdfAreaAnnotation} from '../src/pdf-area-annotation.ts';
const base=process.env.PDF_DEV_URL||'http://127.0.0.1:4187';let server,logs='';
const path=fileURLToPath(new URL('../work/pdf-note-move-access.html',import.meta.url));
mkdirSync(fileURLToPath(new URL('../work/',import.meta.url)),{recursive:true});
const bytes=await addPdfAreaAnnotation(await samplePdf(),{page:1,kind:'note',color:'Yellow',rect:[50,60,70,80],contents:'Access guard note'});
writeFileSync(path,`<base href="/"><div id="root"></div><script type="module">
import React from 'react';import {createRoot} from 'react-dom/client';import {PdfSourceViewer} from '/src/PdfSourceViewer.tsx';
const source={format:'pdf-base64-v1',data:${JSON.stringify(Buffer.from(bytes).toString('base64'))},sourceName:'Guard.pdf',pageCount:3};
window.guard={allowed:true,replacements:0,busy:false,busyStarts:0,refuseOnBusy:false};
function App(){const [view,setView]=React.useState({page:1,zoom:100,rotation:0,thumbnails:false}),[key,setKey]=React.useState('lease1');window.guard.changeKey=()=>setKey('lease2');return React.createElement(PdfSourceViewer,{source,view,onView:p=>setView(v=>({...v,...p})),moveAccessKey:key,canMoveNote:()=>window.guard.allowed,onBusyChange:busy=>{window.guard.busy=busy;if(busy)window.guard.busyStarts++;if(busy&&window.guard.refuseOnBusy)window.guard.allowed=false},onReplaceSource:()=>window.guard.replacements++})}createRoot(document.getElementById('root')).render(React.createElement(App));
</script>`);
let browser,page;const errors=[];
try{
 if(!process.env.PDF_DEV_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'--host','127.0.0.1','--port','4187','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});server.stdout.on('data',chunk=>logs+=chunk);server.stderr.on('data',chunk=>logs+=chunk);let ready=false;for(let i=0;i<150;i++){if(server.exitCode!==null)throw Error('PDF access preview exited: '+logs);try{if(stripVTControlCharacters(logs).includes(base+'/')&&(await fetch(base)).ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}if(!ready)throw Error('PDF access preview unavailable: '+logs)}
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox']});page=await browser.newPage({viewport:{width:1200,height:1000}});page.on('pageerror',e=>errors.push(String(e)));await page.goto(base+'/work/pdf-note-move-access.html');const move=page.getByRole('button',{name:'Move sticky note 1',exact:true}),handle=page.getByRole('button',{name:'Drag selected sticky note',exact:true});await move.waitFor();
 await page.evaluate(()=>window.guard.allowed=false);await move.click();assert.equal(await handle.count(),0);
 await page.evaluate(()=>window.guard.allowed=true);await move.click();await handle.waitFor();await page.evaluate(()=>window.guard.changeKey());await handle.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.guard.replacements),0);
 await move.click();await handle.waitFor();await page.evaluate(()=>window.guard.refuseOnBusy=true);await handle.press('ArrowRight');await page.waitForFunction(()=>window.guard.busyStarts>0&&window.guard.busy===false);assert.equal(await page.evaluate(()=>window.guard.replacements),0);
 console.log(JSON.stringify({startRefusal:true,changedAccessKeyCancels:true,expiryDuringAsyncWriteRefusesReplacement:true}));
}catch(e){console.error(errors,await page?.locator('body').innerText());throw e}finally{await browser?.close();server?.kill();unlinkSync(path)}
