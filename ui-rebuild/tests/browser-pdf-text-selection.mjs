import {chooseBrowserSave} from './fixtures/manual-save-actions.mjs';
import {evaluateWorkspaceFiles,seedWorkspacePage} from './fixtures/workspace-seed.mjs';
import {chromium} from 'playwright-core';import assert from 'node:assert/strict';import {mkdirSync,writeFileSync,existsSync} from 'node:fs';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('../work/browser/',import.meta.url));mkdirSync(out,{recursive:true});const url=process.env.PDF_URL||'http://127.0.0.1:4177/#studio';let server,browser;const errors=[];
try{
 if(!process.env.PDF_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4177','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview exited');try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}if(!ready)throw Error('Preview unavailable')}
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox']});const context=await browser.newContext({viewport:{width:1600,height:1100},permissions:['clipboard-read','clipboard-write']});const page=await context.newPage();page.on('pageerror',error=>errors.push(String(error)));await seedWorkspacePage(page,url,{guestStatus:!process.env.PDF_URL});await page.goto(url,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Adigun PDF Quick Start Guide.pdf'}).click();await page.waitForFunction(()=>document.querySelector('.pdf-source-stage > [role="status"]')?.textContent==='Page 1 of 3');await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);
 const original=await evaluateWorkspaceFiles(page,(files)=>files.find(file=>file.name==='Adigun PDF Quick Start Guide.pdf').pdfSource.data);
 const button=id=>page.locator('[data-ribbon-command="'+id+'"]');await button('pdf-select-text').click();
 const textReady=()=>page.locator('.pdf-selectable-text[data-text-ready="true"]').waitFor();await textReady();
 async function select(text){
  const span=page.locator('.pdf-selectable-text span').filter({hasText:new RegExp('^'+text+'$')});await span.waitFor();await span.scrollIntoViewIfNeeded();let bounds=await span.boundingBox();assert.ok(bounds.width>1&&bounds.height>1);
  // Rotated glyph bounds may extend beyond the scroll viewport despite native scrollIntoView.
  // Use the real wheel before dragging; do not drag into surrounding toolbars or page notes.
  const pane=await page.locator('.pdf-source-stage').boundingBox();
  if(bounds.y<pane.y+4||bounds.y+bounds.height>pane.y+pane.height-4){
   await page.mouse.move(pane.x+pane.width-20,pane.y+pane.height/2);
   await page.mouse.wheel(0,bounds.y+bounds.height/2-(pane.y+pane.height/2));
   await page.waitForFunction(text=>{
    const node=[...document.querySelectorAll('.pdf-selectable-text span')].find(node=>node.textContent===text),pane=node?.closest('.pdf-source-stage');
    if(!node||!pane)return false;const bounds=node.getBoundingClientRect(),clip=pane.getBoundingClientRect();
    return bounds.top>=clip.top&&bounds.bottom<=Math.min(clip.bottom,innerHeight);
   },text,{timeout:5000});bounds=await span.boundingBox();
  }
  assert.ok(bounds.y>=pane.y&&bounds.y+bounds.height<=Math.min(pane.y+pane.height,page.viewportSize().height),'The entire drag target must be visible inside its actual PDF scroll viewport');
  const vertical=bounds.height>bounds.width,start=vertical?[bounds.x+bounds.width/2,bounds.y+1]:[bounds.x+1,bounds.y+bounds.height/2],end=vertical?[bounds.x+bounds.width/2,bounds.y+bounds.height-1]:[bounds.x+bounds.width-1,bounds.y+bounds.height/2];
  await page.mouse.move(...start);await page.mouse.down();await page.mouse.move(...end,{steps:10});await page.mouse.up();const selected=await page.evaluate(()=>getSelection().toString());assert.ok(selected.includes(text),JSON.stringify({selected,text,bounds}));await page.keyboard.press('Control+c');assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),selected);return bounds;
 }
 await select('Project overview');assert.equal(await page.locator('.window-tab.selected .tab-unsaved').count(),0);
 await page.getByLabel('PDF zoom percentage',{exact:true}).selectOption('125');await textReady();await select('Project overview');
 const rotations=[];for(let index=0;index<3;index++){await button('pdf-rotate-right').click();await textReady();const bounds=await select('Project overview');rotations.push({degrees:(index+1)*90,bounds});assert.equal(bounds.height>bounds.width,index!==1)}
 await page.getByRole('button',{name:'View PDF page 2',exact:true}).click();await textReady();await select('Equipment schedule');assert.equal(await page.locator('.pdf-selectable-text span').filter({hasText:/^Project overview$/}).count(),0);
 await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);const after=await evaluateWorkspaceFiles(page,(files)=>files.find(file=>file.name==='Adigun PDF Quick Start Guide.pdf').pdfSource.data);assert.equal(after,original);
 await page.locator('.home-tab').click();await page.locator('.file-main').filter({hasText:'Adigun Docs Quick Start Guide.docx'}).click();await page.locator('.document-editor').waitFor();assert.equal(await page.locator('.pdf-selectable-text').count(),0);await page.locator('.document-tabs .tab-title').filter({hasText:'Adigun PDF Quick Start Guide.pdf'}).click();await textReady();await select('Equipment schedule');await button('pdf-hand').click();assert.equal(await page.locator('.pdf-selectable-text').count(),0);
 await page.getByRole('button',{name:'New document',exact:true}).click();await page.locator('.creation-cards button').filter({hasText:'Blank PDF'}).click();await page.waitForFunction(()=>document.querySelector('.pdf-source-stage > [role="status"]')?.textContent==='Page 1 of 1');await button('pdf-select-text').click();await textReady();assert.equal(await page.locator('.pdf-selectable-text span').count(),0);await page.getByText('This page has no selectable text, or its text is still loading. Image-only pages require OCR.',{exact:false}).waitFor();
 await page.screenshot({path:out+'pdf-text-selection.png',fullPage:true});assert.deepEqual(errors,[]);const report={actualPdfJsTextLayer:true,actualPointerTextSelection:true,nativeClipboardCopy:true,zoom:125,rotations,perDocumentMode:true,originalPdfBytesUnchanged:true,blankPageNoText:true,errors,scope:'Read-only selectable/copyable PDF text checks; selected-text markup has a separate test. No OCR or content-editing claim.'};writeFileSync(out+'pdf-text-selection-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill()}
