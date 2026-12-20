import {chooseBrowserSave} from './fixtures/manual-save-actions.mjs';
import {evaluateWorkspaceFiles,seedWorkspacePage} from './fixtures/workspace-seed.mjs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
const url=process.env.PDF_URL||'http://127.0.0.1:4182/#studio';
const out=new URL('../work/browser/pdf-hierarchy/',import.meta.url);mkdirSync(out,{recursive:true});
let server,browser;
const reports=[];
try{
 if(!process.env.PDF_URL){
  server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4182','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});
  let logs='',ready=false;server.stdout.on('data',data=>logs+=data);server.stderr.on('data',data=>logs+=data);
  for(let attempt=0;attempt<100;attempt++){if(server.exitCode!==null)throw Error('PDF hierarchy preview exited: '+logs);try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}
  if(!ready)throw Error('PDF hierarchy preview unavailable: '+logs);
 }
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox']});
for(const width of [2027,1440,1024]){
 const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];page.on('pageerror',error=>errors.push(String(error)));
 await seedWorkspacePage(page,url,{guestStatus:!process.env.PDF_URL});await page.goto(url,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Adigun PDF Quick Start Guide.pdf'}).click();await page.waitForFunction(()=>document.querySelector('.pdf-source-stage > [role="status"]')?.textContent==='Page 1 of 3');
 await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);
 const before=await evaluateWorkspaceFiles(page,(files)=>files.find(file=>file.name==='Adigun PDF Quick Start Guide.pdf').pdfSource.data);
 const nav=page.locator('.ribbon-menu nav');await nav.getByRole('button',{name:'Comment',exact:true}).click();
 await page.locator('.office-ribbon [data-ribbon-command="pdf-shapes"]').click();
 assert.deepEqual((await page.locator('.office-ribbon-menu button').allTextContents()).map(text=>text.trim()),['Line','Arrow','Rectangle','Oval','Polygon','Cloud','Customize Shape']);
 await page.screenshot({path:new URL(`${width}-shapes.png`,out).pathname});
 await page.locator('[role="menu"] [data-ribbon-command="pdf-shape-cloud"]').click();
 let dialog=page.getByRole('dialog',{name:'Cloud',exact:true});await dialog.waitFor();assert.equal(await dialog.getByRole('button',{name:'Apply',exact:true}).isDisabled(),true);await page.keyboard.press('Escape');
 await nav.getByRole('button',{name:'Edit',exact:true}).click();await page.locator('.office-ribbon [data-ribbon-command="pdf-link"]').click();
 assert.deepEqual((await page.locator('.office-ribbon-menu button').allTextContents()).map(text=>text.trim()),['Add/Edit Link','Remove All Links']);await page.locator('[role="menu"] [data-ribbon-command="pdf-link-add-edit"]').click();
 dialog=page.getByRole('dialog',{name:'Add/Edit Link',exact:true});await dialog.waitFor();
 assert.deepEqual(await dialog.locator('select').nth(0).locator('option').allTextContents(),['Solid','Dashed']);
 assert.deepEqual(await dialog.locator('input[type="radio"]').evaluateAll(items=>items.map(item=>item.value)),['Go to Page View','Go to Specified Page','Open Web Page','Open File']);
 await dialog.getByLabel('Line Thickness',{exact:true}).fill('2');await dialog.getByLabel('Link Web Address',{exact:true}).fill('https://example.com/');assert.equal(await dialog.getByRole('button',{name:'Apply',exact:true}).isDisabled(),true);
 const bounds=await dialog.boundingBox();assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=1000);
 const overflow=await dialog.evaluate(panel=>[...panel.querySelectorAll('input,select')].some(control=>{const box=control.getBoundingClientRect(),outer=panel.getBoundingClientRect();return box.left<outer.left||box.right>outer.right}));assert.equal(overflow,false);
 assert.equal(/not connected|not implemented|requires a genuine|placeholder/i.test(await page.locator('body').innerText()),false);
 await page.screenshot({path:new URL(`${width}-link-settings.png`,out).pathname});await dialog.getByRole('button',{name:'Close',exact:true}).click();
 await page.locator('.office-ribbon [data-ribbon-command="pdf-edit-stamp"]').click();
 assert.deepEqual((await page.locator('.office-ribbon-menu button').allTextContents()).map(text=>text.trim()),['Add Custom Stamp','Witness','Sign Here','Initial Here','Check Mark','Cross Mark','Approved','Not Approved','Void']);
 await page.screenshot({path:new URL(`${width}-stamps.png`,out).pathname});await page.locator('[role="menu"] [data-ribbon-command="pdf-stamp-custom-add"]').click();
 const stamp=page.getByRole('dialog',{name:'Add Custom Stamp',exact:true});await stamp.waitFor();const stampBounds=await stamp.boundingBox();assert.ok(stampBounds.x>=0&&stampBounds.y>=0&&stampBounds.x+stampBounds.width<=width&&stampBounds.y+stampBounds.height<=1000);await stamp.getByRole('button',{name:'Close',exact:true}).focus();await page.keyboard.press('Tab');assert.equal(await stamp.evaluate(panel=>panel.contains(document.activeElement)),true);assert.deepEqual(await stamp.getByRole('tab').allTextContents(),['Round Stamp','Rectangular Stamp','Import Picture']);
 await stamp.getByLabel('Content 1',{exact:true}).fill('Inspection');await stamp.getByRole('tab',{name:'Round Stamp',exact:true}).focus();await page.keyboard.press('ArrowRight');assert.equal(await stamp.getByRole('tab',{name:'Rectangular Stamp',exact:true}).getAttribute('aria-selected'),'true');await stamp.getByLabel('Stamp Text',{exact:true}).pressSequentially('Approved');assert.equal(await stamp.getByLabel('Stamp Text',{exact:true}).inputValue(),'Approved');assert.equal(await stamp.getByRole('button',{name:'Insert Date/Time',exact:true}).isDisabled(),true);
 await page.keyboard.press('ArrowRight');await stamp.getByRole('tab',{name:'Import Picture',exact:true}).click();assert.equal(await stamp.getByLabel('Stamp Picture',{exact:true}).getAttribute('accept'),'image/png,image/jpeg');assert.equal(await stamp.getByRole('button',{name:'Apply',exact:true}).isDisabled(),true);
 await stamp.getByLabel('Stamp Picture',{exact:true}).setInputFiles({name:'local-stamp.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAICAIAAAB/FOjAAAAAGklEQVR4nGP8z4AdMDJgl2HCoR4nGNVADAAAAHACD7N656kAAAAASUVORK5CYII=','base64')});await page.evaluate(()=>{window.__stampFileInput=document.querySelector('[aria-label="Stamp Picture"]')});
 await page.screenshot({path:new URL(`${width}-custom-stamp.png`,out).pathname});await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.__stampFileInput.files.length),0);await page.evaluate(()=>delete window.__stampFileInput);await page.locator('.office-ribbon [data-ribbon-command="pdf-edit-stamp"]').click();await page.locator('[role="menu"] [data-ribbon-command="pdf-stamp-custom-add"]').click();const reopened=page.getByRole('dialog',{name:'Add Custom Stamp',exact:true});assert.equal(await reopened.getByRole('tab',{name:'Round Stamp',exact:true}).getAttribute('aria-selected'),'true');assert.equal(await reopened.getByLabel('Content 1',{exact:true}).inputValue(),'');await page.keyboard.press('Escape');
 assert.equal(await page.locator('.quick-access [aria-label="Undo"]').isEnabled(),false);assert.equal(await page.locator('.quick-access [aria-label="Redo"]').isEnabled(),false);assert.equal(await page.locator('.window-tab.selected .tab-unsaved').count(),0);
 await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);assert.equal(await evaluateWorkspaceFiles(page,(files)=>files.find(file=>file.name==='Adigun PDF Quick Start Guide.pdf').pdfSource.data),before);assert.deepEqual(errors,[]);
 reports.push({width,sevenShapeChoices:true,linkDropdown:true,stampDropdownAndThreeCustomTabs:true,appearanceAndFourActions:true,unavailableApplyDisabled:true,noDeveloperStatusLabels:true,bytesUnchanged:true,noHistoryOrDirtyMutation:true,errors});await page.close();
}writeFileSync(new URL('report.json',out),JSON.stringify(reports,null,2));console.log(JSON.stringify(reports));}finally{try{await browser?.close()}finally{if(server){server.kill();await new Promise(resolve=>{if(server.exitCode!==null||server.signalCode)resolve();else server.once('exit',resolve)})}}}
