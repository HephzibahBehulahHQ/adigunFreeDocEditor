import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const out=fileURLToPath(new URL('../work/browser/file-menu/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.FILE_MENU_URL||'http://127.0.0.1:4173/';let server,browser;const errors=[],checks=[];
try{
 if(!process.env.FILE_MENU_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('File menu preview exited');try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}if(!ready)throw Error('File menu preview did not start');}
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox']});
 for(const [kind,name] of [['Docs','Adigun Docs Quick Start Guide.docx'],['Sheets','Adigun Sheets Quick Start Guide.xlsx'],['Slides','Adigun Slides Quick Start Guide.pptx'],['PDF','Adigun PDF Quick Start Guide.pdf']]){
  const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',error=>errors.push(String(error)));await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:name}).click();if(kind==='PDF')await page.waitForFunction(()=>/^Page \d+ of \d+$/.test(document.querySelector('.pdf-source-stage > [role="status"]')?.textContent||''));
  const trigger=page.locator('.menu-button'),menu=page.getByRole('region',{name:'File menu',exact:true});await page.locator('.quick-access [aria-label="Save"]').click();
  const saved=()=>page.evaluate(name=>{const f=JSON.parse(localStorage.getItem('adigun-rebuild-files')||'[]').find(file=>file.name===name);if(!f)throw Error('Saved document missing');return {html:f.html,cells:f.cells,cellFormats:f.cellFormats,slides:f.slides,pdfSource:f.pdfSource,pageLayout:f.pageLayout,page:f.page}},name),baseline=await saved();
  async function open(){await trigger.click();await menu.waitFor();await page.waitForFunction(()=>document.activeElement===document.querySelector('.file-menu button'));assert.equal(await trigger.getAttribute('aria-expanded'),'true')}
  async function focused(text){await page.waitForFunction(text=>document.activeElement?.textContent===text,text)}
  await open();await page.keyboard.press('End');await focused('Close Tab');await page.keyboard.press('Home');await focused('New');await page.keyboard.press('ArrowUp');await focused('Close Tab');await page.keyboard.press('ArrowDown');await focused('New');await page.keyboard.press('Escape');await menu.waitFor({state:'detached'});assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  await open();await page.keyboard.press('Tab');await menu.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>document.activeElement===document.body),false);
  await open();const home=page.locator('.ribbon-menu nav').getByRole('button',{name:'Home',exact:true});await home.click();await menu.waitFor({state:'detached'});assert.equal(await home.evaluate(e=>e===document.activeElement),true);
  assert.equal(await page.locator('.window-tab.selected .tab-unsaved').count(),0);await open();await menu.getByRole('button',{name:'Save',exact:true}).click();await menu.waitFor({state:'detached'});assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);assert.deepEqual(await saved(),baseline);assert.equal(await page.locator('.window-tab.selected .tab-unsaved').count(),0);
  checks.push({kind,keyboardNavigation:true,escapeFocus:true,tabDismissal:true,outsideFocus:true,saveDismissal:true,contentUnchanged:true});if(kind==='Slides'){await open();await page.screenshot({path:out+'slides-file-flyout.png'});await page.keyboard.press('Escape')}await page.close();
 }
 assert.deepEqual(errors,[]);const report={checks,errors,scope:'Shared File flyout keyboard/outside/action focus and saved model invariants across four editors; not completion of unavailable File commands.'};writeFileSync(out+'report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill()}
