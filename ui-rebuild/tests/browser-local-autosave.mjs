import {chooseBrowserSave} from './fixtures/manual-save-actions.mjs';
import {decryptWorkspacePageCiphertext} from './fixtures/workspace-seed.mjs';
import {evaluateWorkspaceFiles,waitForWorkspaceFiles} from './fixtures/workspace-seed.mjs';
import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
/** Coordinated compiled-build browser test. AUTOSAVE_URL reuses root's running preview. */
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const out=fileURLToPath(new URL('../work/browser/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.AUTOSAVE_URL||'http://127.0.0.1:4173/#studio';
const executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
if(!executablePath)throw Error('Chromium is required.');
const debounce=1000,key='private-workspace-test-read',errors=[],checks=[];
let server,browser;
try{
 if(!process.env.AUTOSAVE_URL){
  server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});
  let ready=false,logs='';server.stdout.on('data',data=>logs+=data);server.stderr.on('data',data=>logs+=data);
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview exited: '+logs);try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}
  if(!ready)throw Error('Preview startup timed out: '+logs);
 }
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',error=>errors.push(String(error)));
 // Observe real Storage calls and inject the browser's real quota exception at that boundary.
 // No editor or AutoSave implementation is stubbed.
 await page.addInitScript(()=>{
  const original=Storage.prototype.setItem;window.__localAutoSaveWrites=[];window.__localAutoSaveAttempts=[];window.__localAutoSaveQuota=false;
  Storage.prototype.setItem=function(name,value){
   if(name.startsWith('adigun-private-workspace-v1:')){
    window.__localAutoSaveAttempts.push({value:String(value),at:performance.now(),quota:window.__localAutoSaveQuota});
    if(window.__localAutoSaveQuota)throw new DOMException('Storage quota exceeded','QuotaExceededError');
   }
   const result=original.call(this,name,value);
   if(name.startsWith('adigun-private-workspace-v1:'))window.__localAutoSaveWrites.push({value:String(value),at:performance.now()});
   return result;
  };
 });
 await seedWorkspacePage(page,address,{guestStatus:!process.env.AUTOSAVE_URL});await page.goto(address,{waitUntil:'networkidle'});
 async function openDocs(){await page.locator('.file-main').filter({hasText:'Adigun Docs Quick Start Guide.docx'}).click();await page.locator('.document-editor').waitFor()}
 await openDocs();
 const editor=page.locator('.document-editor'),toggle=page.getByRole('switch',{name:'AutoSave',exact:true});
 const checked=()=>toggle.getAttribute('aria-checked');
 const storage=()=>evaluateWorkspaceFiles(page,(files,name)=>JSON.stringify(files),key);
 const writeCount=()=>page.evaluate(()=>window.__localAutoSaveWrites.length);
 async function append(text){await editor.press('Control+End');await editor.press('Enter');await editor.pressSequentially(text);await page.waitForFunction(marker=>document.querySelector('.document-editor')?.textContent?.includes(marker),text)}
 async function dirty(expected){await page.waitForFunction(wanted=>Boolean(document.querySelector('.window-tab.selected .tab-unsaved'))===wanted,expected)}
 async function waitStored(marker){await waitForWorkspaceFiles(page,(files,{key,marker})=>{const value=JSON.stringify(files);return !!value&&JSON.parse(value).some(file=>file.kind==='docs'&&file.html.includes(marker))},{key,marker});await dirty(false)}
 assert.equal(await checked(),'false');
 await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);await dirty(false);
 const baseline=await storage(),baselineWrites=await writeCount();
 await append('AutoSave default-off unsaved edit');await dirty(true);await page.waitForTimeout(debounce*2+200);
 assert.equal(await storage(),baseline);assert.equal(await writeCount(),baselineWrites);assert.equal(await checked(),'false');
 checks.push('Default off: genuine document editing stays unsaved and produces no storage write');
 await toggle.click();assert.equal(await checked(),'true');
 await append('AutoSave enabled persisted edit');await waitStored('AutoSave enabled persisted edit');
 assert.match(await storage(),/AutoSave default-off unsaved edit/);assert.equal(await writeCount(),baselineWrites+1);
 checks.push('Enable: current edited document is genuinely persisted locally and dirty state clears');
 const beforeCancel=await storage(),writesBeforeCancel=await writeCount();
 await append('AutoSave cancelled pending edit');await dirty(true);await toggle.click();assert.equal(await checked(),'false');
 await page.waitForTimeout(debounce*2+200);
 assert.equal(await storage(),beforeCancel);assert.equal(await writeCount(),writesBeforeCancel);assert.match(await editor.innerText(),/AutoSave cancelled pending edit/);await dirty(true);
 checks.push('Disable cancels pending debounce without writing or discarding unsaved content');
 // Several real edits within the debounce window must yield exactly one latest snapshot.
 await toggle.click();await append('AutoSave burst first snapshot');await page.waitForTimeout(120);await append('AutoSave burst final snapshot');
 await waitStored('AutoSave burst final snapshot');await page.waitForTimeout(debounce+200);
 assert.equal(await writeCount(),writesBeforeCancel+1);assert.match(await storage(),/AutoSave burst first snapshot/);assert.match(await storage(),/AutoSave cancelled pending edit/);
 const last=await decryptWorkspacePageCiphertext(page,await page.evaluate(()=>window.__localAutoSaveWrites.at(-1).value));assert.ok(last.some(file=>file.kind==='docs'&&file.html.includes('AutoSave burst final snapshot')));
 checks.push('Debounce writes one latest snapshot after a burst, including previously unsaved changes');
 const beforeQuota=await storage(),writesBeforeQuota=await writeCount();await page.evaluate(()=>{window.__localAutoSaveQuota=true});
 await append('AutoSave quota failure retained edit');await dirty(true);
 await page.waitForFunction(()=>document.querySelector('[role="switch"][aria-label="AutoSave"]')?.getAttribute('aria-checked')==='false');
 assert.match(await page.locator('.toast').innerText(),/AutoSave could not save in this browser/);
 assert.equal(await storage(),beforeQuota);assert.equal(await writeCount(),writesBeforeQuota);assert.match(await editor.innerText(),/AutoSave quota failure retained edit/);await dirty(true);
 assert.equal(await page.evaluate(()=>window.__localAutoSaveAttempts.filter(attempt=>attempt.quota).length),1);
 checks.push('Quota exception disables AutoSave, reports failure and retains unsaved live content without overwriting stored files');
 await page.evaluate(()=>{window.__localAutoSaveQuota=false});await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);await waitStored('AutoSave quota failure retained edit');
 await toggle.click();assert.equal(await checked(),'true');
 // The same switch must save genuine edits in the other document models without clearing undo history.
 const sheetMarker='AutoSaved ledger heading',slideMarker='AutoSaved presentation title';
 await page.locator('.home-tab').click();await page.locator('.file-main').filter({hasText:'Adigun Sheets Quick Start Guide.xlsx'}).click();await page.getByLabel('Formula bar',{exact:true}).waitFor();assert.equal(await checked(),'true');
 const storedSheetBefore=JSON.parse(await storage()).find(file=>file.kind==='sheets'&&file.name==='Adigun Sheets Quick Start Guide.xlsx'),originalA1=storedSheetBefore.cells.A1??'';
 const nameBox=page.getByLabel('Name box',{exact:true}),formula=page.getByLabel('Formula bar',{exact:true});await nameBox.fill('A1');await nameBox.press('Enter');await formula.fill(sheetMarker);await formula.press('Tab');await dirty(true);
 async function waitModel(kind,field,value){await waitForWorkspaceFiles(page,(files,{key,kind,field,value})=>{const file=files.find(file=>file.kind===kind&&file.name===(kind==='sheets'?'Adigun Sheets Quick Start Guide.xlsx':'Adigun Slides Quick Start Guide.pptx'));return kind==='sheets'?file?.cells[field]===value:file?.slides[0]?.[field]===value},{key,kind,field,value});await dirty(false)}
 await waitModel('sheets','A1',sheetMarker);assert.equal(await page.locator('.quick-access [aria-label="Undo"]').isEnabled(),true);
 await page.locator('.quick-access [aria-label="Undo"]').click();await page.waitForFunction(value=>document.querySelector('[aria-label="Cell A1"]')?.value===value,originalA1);assert.equal(await page.locator('.quick-access [aria-label="Redo"]').isEnabled(),true);await page.locator('.quick-access [aria-label="Redo"]').click();await waitModel('sheets','A1',sheetMarker);
 checks.push('Sheets: real cell edit persists as raw cells.A1, dirty clears, and actual undo/redo still works after AutoSave');
 await page.locator('.home-tab').click();await page.locator('.file-main').filter({hasText:'Adigun Slides Quick Start Guide.pptx'}).click();const slideTitle=page.getByRole('textbox',{name:'Slide title',exact:true});await slideTitle.waitFor();assert.equal(await checked(),'true');const originalTitle=await slideTitle.textContent();
 await slideTitle.focus();await slideTitle.press('Control+a');await page.keyboard.insertText(slideMarker);await dirty(true);await waitModel('slides','title',slideMarker);assert.equal(await page.locator('.quick-access [aria-label="Undo"]').isEnabled(),true);
 await page.locator('.quick-access [aria-label="Undo"]').click();await page.waitForFunction(value=>document.querySelector('[aria-label="Slide title"]')?.textContent===value,originalTitle);assert.equal(await page.locator('.quick-access [aria-label="Redo"]').isEnabled(),true);await page.locator('.quick-access [aria-label="Redo"]').click();await waitModel('slides','title',slideMarker);
 checks.push('Slides: real editable title persists as raw slides[0].title, dirty clears, and actual undo/redo still works after AutoSave');
 await page.reload({waitUntil:'networkidle'});await page.getByRole('textbox',{name:'Slide title',exact:true}).waitFor();assert.equal(await page.getByRole('textbox',{name:'Slide title',exact:true}).textContent(),slideMarker);await page.locator('.home-tab').click();await openDocs();
 assert.equal(await checked(),'false');assert.match(await editor.innerText(),/AutoSave quota failure retained edit/);await dirty(false);await page.waitForTimeout(debounce+200);assert.equal(await writeCount(),0);
 checks.push('Reload retains saved file content, resets session-only AutoSave preference to off and performs no automatic storage write');
 await page.locator('.home-tab').click();await page.locator('.file-main').filter({hasText:'Adigun Sheets Quick Start Guide.xlsx'}).click();await page.waitForFunction(value=>document.querySelector('[aria-label="Cell A1"]')?.value===value,sheetMarker);assert.equal(await checked(),'false');await dirty(false);
 await page.locator('.home-tab').click();await page.locator('.file-main').filter({hasText:'Adigun Slides Quick Start Guide.pptx'}).click();await page.waitForFunction(value=>document.querySelector('[aria-label="Slide title"]')?.textContent===value,slideMarker);assert.equal(await checked(),'false');await dirty(false);assert.equal(await writeCount(),0);
 checks.push('Saved Sheets cell and Slides title both reopen correctly after reload with session AutoSave off and no new writes');
 await page.locator('.home-tab').click();await openDocs();

 await page.screenshot({path:out+'local-autosave-browser.png',fullPage:true});assert.deepEqual(errors,[]);
 const report={checks,errors,debounceMs:debounce,scope:'Local browser document-file AutoSave only; no cloud synchronisation or AI behavior is exercised.'};
 writeFileSync(out+'local-autosave-browser-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill()}
