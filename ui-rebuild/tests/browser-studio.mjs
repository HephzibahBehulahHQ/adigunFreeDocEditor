import {chooseBrowserSave} from './fixtures/manual-save-actions.mjs';
import {installGuestStatusTransport} from './fixtures/workspace-seed.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('../work/browser/',import.meta.url)),errors=[];mkdirSync(out,{recursive:true});
const address=process.env.STUDIO_URL||'http://127.0.0.1:4173/',executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(path=>existsSync(path));
if(!executablePath)throw Error('Set BROWSER_EXECUTABLE_PATH to an installed Chromium/Chrome executable.');
let server,browser;
try{
 if(!process.env.STUDIO_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let logs='';server.stderr.on('data',data=>logs+=data);server.stdout.on('data',data=>logs+=data);let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Browser test server failed: '+logs);try{const response=await fetch(address);if(response.ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}if(!ready)throw Error('Browser test server did not become ready: '+logs);}
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});page.on('pageerror',error=>errors.push(String(error)));
 if(!process.env.STUDIO_URL)await installGuestStatusTransport(page,address);await page.goto(address,{waitUntil:'networkidle'});
 assert.equal(await page.locator('#adigun-suite-root').isVisible(),false);await page.locator('.cine-dock button').last().click();await page.locator('[data-cine-setting=info]').click();await page.getByRole('button',{name:'Sheets',exact:true}).click();assert.equal(await page.locator('#hb-lesson-title').textContent(),'Calculate a simple budget');await page.locator('#hb-show-native-capture').click();await page.locator('#hb-native-capture[open]').waitFor();await page.waitForFunction(()=>document.querySelector('#hb-native-capture img').naturalWidth===1440);await page.locator('#hb-close-native-capture').click();await page.locator('#hb-native-capture').waitFor({state:'hidden'});await page.getByRole('link',{name:'Open native Studio →',exact:true}).click();await page.locator('#adigun-suite-root').waitFor();
 await page.getByRole('button',{name:'Tools',exact:true}).click();
 const rail=await page.locator('.app-rail').boundingBox(),nav=await page.locator('.home-nav').boundingBox();assert.equal(rail.width,56);assert.equal(nav.width,210);
 await page.getByRole('button',{name:'Open Markdown & HTML Studio',exact:true}).click();
 const source='# Installation notes\n\n**Project:** Fresh document workspace\n\n- Review equipment\n- [x] Record serial numbers\n\n| Part | Quantity |\n| --- | --- |\n| Cable | 2 |\n| Switch | 1 |\n\n```text\nRetain original source files.\n```';
 await page.getByRole('textbox',{name:'Studio source',exact:true}).fill(source);
 await page.locator('.studio-preview h1').waitFor();assert.equal(await page.locator('.studio-preview h1').textContent(),'Installation notes');assert.equal(await page.locator('.studio-preview table tbody tr').count(),2);
 const settings=await page.locator('.tool-settings').boundingBox();assert.equal(settings.width,300);
 await page.screenshot({path:out+'studio-chromium-desktop.png',fullPage:true});
 let pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download HTML',exact:true}).click();let download=await pending;await download.saveAs(out+'studio-chromium.html');assert.match(readFileSync(out+'studio-chromium.html','utf8'),/<h1>Installation notes<\/h1>/);
 pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download Markdown',exact:true}).click();download=await pending;await download.saveAs(out+'studio-chromium.md');assert.equal(readFileSync(out+'studio-chromium.md','utf8'),source);
 await page.getByRole('button',{name:'HTML',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[aria-label="Studio source"]').value.startsWith('<h1>'));
 await page.getByRole('button',{name:'Undo Studio source',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[aria-label="Studio source"]').value.startsWith('# Installation'));
 await page.getByRole('button',{name:'Open Editable Content in Docs',exact:true}).click();await page.locator('.document-editor h1').waitFor();assert.equal(await page.locator('.document-editor h1').textContent(),'Installation notes');await page.locator('.document-editor').press('Control+End');await page.locator('.document-editor').press('Enter');await page.locator('.document-editor').pressSequentially('Reviewed in Chromium');assert.match(await page.locator('.document-editor').innerText(),/Reviewed in Chromium/);await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);
 await page.locator('[data-tool-tab] .tab-title').click();assert.equal(await page.getByRole('textbox',{name:'Studio source',exact:true}).inputValue(),source);
 await page.setViewportSize({width:1024,height:768});await page.screenshot({path:out+'studio-chromium-1024.png',fullPage:true});assert.ok(await page.getByRole('textbox',{name:'Studio source',exact:true}).isVisible());assert.ok(await page.getByRole('button',{name:'Download HTML',exact:true}).isVisible());
 assert.deepEqual(errors,[]);const report={browser:'Chromium',desktop:{viewport:[1440,1000],railWidth:rail.width,sidebarWidth:nav.width,settingsWidth:settings.width},smallerViewport:[1024,768],actualDownloads:['HTML','Markdown'],docsHandoff:'headings/table/edit/save and return to preserved Studio source',errors,scope:'actual browser interaction/layout checks; authoritative WPS pixel comparison not performed'};writeFileSync(out+'studio-chromium-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill()}
