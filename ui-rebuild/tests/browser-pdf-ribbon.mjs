import {chooseBrowserSave} from './fixtures/manual-save-actions.mjs';
import {evaluateWorkspaceFiles,seedWorkspacePage} from './fixtures/workspace-seed.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {pdfRibbonTabs,pdfRibbonInventory} from '../src/pdf-ribbon-catalog.ts';
import {readPdf} from '../src/pdf-engine.ts';
const out=fileURLToPath(new URL('../work/browser/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.PDF_URL||'http://127.0.0.1:4173/#studio',executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(path=>existsSync(path));
if(!executablePath)throw Error('A Chromium executable is required.');
let server,browser;const errors=[];
try{
 if(!process.env.PDF_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let logs='';server.stderr.on('data',data=>logs+=data);server.stdout.on('data',data=>logs+=data);let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error(logs);try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}if(!ready)throw Error('Preview did not start: '+logs)}
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.on('pageerror',error=>errors.push(String(error)));await seedWorkspacePage(page,address,{guestStatus:!process.env.PDF_URL});await page.goto(address,{waitUntil:'networkidle'});
 await page.locator('.file-main').filter({hasText:'Adigun PDF Quick Start Guide.pdf'}).click();await page.waitForFunction(()=>document.querySelector('.pdf-extracted-text')?.textContent.includes('Project overview'));
 assert.deepEqual(await page.locator('.ribbon-menu nav button').allTextContents(),pdfRibbonTabs.map(tab=>tab.label));
 let measured=0;
 for(const tab of pdfRibbonTabs){
  await page.locator('.ribbon-menu nav button').filter({hasText:new RegExp('^'+tab.label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')}).click();
  assert.equal(await page.locator('.office-ribbon [data-ribbon-group]').count(),tab.groups.length);
  for(const group of tab.groups)for(const item of group.items){
   const root=page.locator('.office-ribbon [data-ribbon-command="'+item.id+'"]');assert.equal(await root.count(),1,item.id);measured++;
   if(item.children){await root.click();for(const child of item.children){const entry=page.locator('[role="menu"] [data-ribbon-command="'+child.id+'"]');assert.equal(await entry.count(),1,child.id);measured++}await page.keyboard.press('Escape')}
  }
 }
 assert.equal(measured,pdfRibbonInventory().reduce((sum,tab)=>sum+tab.includingSubmenus,0));
 await page.locator('.ribbon-menu nav button').filter({hasText:/^Home$/}).click();
 await page.locator('[data-ribbon-command="pdf-fit-width"]').click();await page.waitForFunction(()=>!document.querySelector('.pdf-source-paper canvas')?.hidden);
 const zoom=await page.getByLabel('PDF zoom percentage',{exact:true}).inputValue();assert.ok(Number(zoom)>=25&&Number(zoom)<=200);
 await page.locator('[data-ribbon-command="pdf-hand"]').click();assert.equal(await page.locator('.pdf-source-stage.pdf-hand-mode').count(),1);
 let pending=page.waitForEvent('download');await page.locator('[data-ribbon-command="pdf-screenshot"]').click();let download=await pending;await download.saveAs(out+'pdf-ribbon-page.png');assert.deepEqual([...readFileSync(out+'pdf-ribbon-page.png').subarray(0,8)],[137,80,78,71,13,10,26,10]);
 await page.locator('.ribbon-menu nav button').filter({hasText:/^Page$/}).click();await page.locator('[data-ribbon-command="pdf-insert-pages"]').click();await page.locator('[data-ribbon-command="pdf-insert-blank"]').click();await page.waitForFunction(()=>document.querySelector('.pdf-source-stage [role="status"]')?.textContent==='Page 2 of 4');
 await page.locator('[data-ribbon-command="pdf-rotate-pages"]').click();await page.locator('[data-ribbon-command="pdf-rotate-page-right"]').click();await page.waitForFunction(()=>{const canvas=document.querySelector('[aria-label="Rendered PDF page 2"]');return canvas&&!canvas.hidden&&canvas.width>canvas.height});
 await page.locator('.ribbon-menu nav button').filter({hasText:/^Home$/}).click();pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download PDF',exact:true}).click();download=await pending;await download.saveAs(out+'pdf-ribbon-edited.pdf');let parsed=await readPdf(new Uint8Array(readFileSync(out+'pdf-ribbon-edited.pdf')));assert.equal(parsed.getPageCount(),4);assert.equal(parsed.getPage(1).getRotation().angle,90);
 await page.locator('.ribbon-menu nav button').filter({hasText:/^Page$/}).click();page.once('dialog',dialog=>dialog.accept());await page.locator('[data-ribbon-command="pdf-delete-page"]').click();await page.waitForFunction(()=>document.querySelector('.pdf-source-stage [role="status"]')?.textContent==='Page 2 of 3');
 await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);const saved=await evaluateWorkspaceFiles(page,(files)=>files.find(file=>file.name==='Adigun PDF Quick Start Guide.pdf'));assert.equal(saved.pdfSource.pageCount,3);assert.equal(saved.page,2);
 await page.screenshot({path:out+'pdf-ribbon-desktop.png',fullPage:true});assert.deepEqual(errors,[]);
 const report={inventory:pdfRibbonInventory(),measuredPlacements:measured,realBinaryInsertRotateDelete:true,actualPngDownload:true,fitWidth:true,handMode:true,saveModifiedSource:true,errors,remaining:'Area annotations have separate tests. Existing area annotation editing, content editing, secure protection, Office conversion and AI engines remain unavailable.'};writeFileSync(out+'pdf-ribbon-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill()}
