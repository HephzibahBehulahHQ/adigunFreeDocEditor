import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {docsVisibleRibbonCatalog as docsRibbonCatalog} from '../src/docs-visible-menus.ts';
const base=fileURLToPath(new URL('..',import.meta.url)),out=base+'/work/browser/';mkdirSync(out,{recursive:true});
const address=process.env.DOCS_URL||'http://127.0.0.1:4185/#studio';let browser,server;const errors=[],checks=[];
try{
 if(!process.env.DOCS_URL){server=spawn(process.execPath,[base+'/node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4185','--strictPort'],{cwd:base,stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Visibility preview exited');try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Visibility preview failed');}
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:2027,height:1000}});page.on('pageerror',e=>errors.push(String(e)));await seedWorkspacePage(page,address,{guestStatus:!process.env.DOCS_URL});await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Docs Quick'}).first().click();const editor=page.locator('.document-editor');await editor.waitFor();
 const snapshot=()=>editor.evaluate(el=>({json:el.editor.getJSON(),undo:el.editor.can().undo(),redo:el.editor.can().redo()}));const initial=await snapshot();
 for(const width of [2027,1440,1024]){await page.setViewportSize({width,height:1000});for(const [tab,groups] of Object.entries(docsRibbonCatalog)){
  await page.locator('.ribbon-menu nav').getByRole('button',{name:tab,exact:true}).click();const region=page.getByRole('region',{name:`Docs ${tab} ribbon`,exact:true});await region.waitFor();
  // Inspect a real source-marked empty split in every tab containing one.
  const item=groups.flatMap(g=>g.items).find(i=>i.kind==='split'&&!i.children?.length&&!i.control);
  if(item){const arrow=region.getByRole('button',{name:item.label.replace(/ \(unverified tooltip\)/g,'')+' options',exact:true});await arrow.scrollIntoViewIfNeeded();assert.equal(await arrow.isEnabled(),true);await arrow.click();const dialog=page.getByRole('dialog');await dialog.waitFor();assert.equal(await dialog.getByRole('button',{name:'Apply',exact:true}).isDisabled(),true);assert.doesNotMatch(await dialog.innerText(),/not connected|placeholder|reference|not implemented|developer/i);await page.keyboard.press('Control+z');await page.keyboard.press('Control+x');assert.deepEqual(await snapshot(),initial);await page.keyboard.press('Escape');assert.equal(await arrow.evaluate(el=>el===document.activeElement),true);await arrow.click();await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();assert.equal(await arrow.evaluate(el=>el===document.activeElement),true);}
  console.log('inspected',width,tab);checks.push({width,tab,emptySplit:item?.id??null});
 }
 assert.deepEqual(await snapshot(),initial);await page.screenshot({path:out+`docs-visibility-${width}.png`});}
 // An ordinary unavailable leaf exposes a panel, while a genuine formatting command still edits and undoes.
 await page.locator('.ribbon-menu nav').getByRole('button',{name:'Insert',exact:true}).click();await page.getByRole('region',{name:'Docs Insert ribbon'}).getByRole('button',{name:'Icons',exact:true}).click();await page.getByRole('dialog',{name:'Icons',exact:true}).waitFor();await page.keyboard.press('Tab');await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),initial);
 await editor.evaluate(el=>el.editor.commands.setTextSelection({from:1,to:5}));await page.locator('.ribbon-menu nav').getByRole('button',{name:'Home',exact:true}).click();await page.getByRole('region',{name:'Docs Home ribbon'}).getByRole('button',{name:'Bold',exact:true}).click();assert.notDeepEqual((await snapshot()).json,initial.json);await page.locator('.quick-access [aria-label="Undo"]').click();assert.deepEqual((await snapshot()).json,initial.json);
 const home=page.getByRole('region',{name:'Docs Home ribbon'});await home.getByRole('button',{name:'Font settings',exact:true}).click();await page.getByRole('dialog',{name:'Font settings',exact:true}).waitFor();await page.keyboard.press('Escape');assert.deepEqual((await snapshot()).json,initial.json);
 const family=page.getByRole('region',{name:'Docs Home ribbon'}).locator('[data-ribbon-control="docs.home.font-family"]');assert.equal(await family.locator('select').count(),1);assert.equal(await family.locator('.office-ribbon-dropdown').count(),0);
 assert.deepEqual(errors,[]);writeFileSync(out+'docs-visibility-report.json',JSON.stringify({checks,errors,scope:'Visibility and truthful pending panels; no complete WPS submenu or engine parity claim.'},null,2));console.log(JSON.stringify({checks:checks.length,errors}));
}finally{await browser?.close();server?.kill()}
