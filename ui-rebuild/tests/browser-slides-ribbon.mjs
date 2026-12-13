import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
/** Run after root's coordinated build: node --experimental-strip-types tests/browser-slides-ribbon.mjs */
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {slidesRibbonTabs,slidesRibbonInventory} from '../src/slides-ribbon-catalog.ts';
const out=fileURLToPath(new URL('../work/browser/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.SLIDES_URL||'http://127.0.0.1:4173/#studio';
const executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
if(!executablePath)throw Error('Chromium is required.');
let server,browser;const errors=[],inventory=[],unreachable=[];
try{
 if(!process.env.SLIDES_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview exited');try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Preview startup timed out');}
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:2027,height:1000}});page.on('pageerror',error=>errors.push(String(error)));
 await seedWorkspacePage(page,address,{guestStatus:!process.env.SLIDES_URL});await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Adigun Slides Quick Start Guide.pptx'}).click();
 const nav=page.locator('.ribbon-menu nav');
 assert.deepEqual(await nav.locator('button').allTextContents(),slidesRibbonTabs.map(tab=>tab.label));
 for(const tab of slidesRibbonTabs){
  await nav.getByRole('button',{name:tab.label,exact:true}).click();
  const region=page.getByRole('region',{name:`Slides ${tab.label} ribbon`,exact:true});await region.waitFor();
  assert.equal(await region.locator('[data-ribbon-group]').count(),tab.groups.length,`${tab.label} groups`);
  let controls=0,submenuEntries=0;
  for(const group of tab.groups)for(const item of group.items){
   const placement=region.locator(`[data-ribbon-command="${item.id}"]`);assert.ok(await placement.count(),`${item.id} missing`);controls++;
   if(!item.children?.length)continue;
   const menuButton=region.locator(`button[data-ribbon-command="${item.id}"][aria-haspopup="menu"]`).last();
   if(!await menuButton.count()){unreachable.push({id:item.id,reason:'custom control does not expose catalog submenu'});continue}
   assert.equal(await menuButton.isDisabled(),false,`${item.id} submenu should remain inspectable`);
   await menuButton.click();
   for(const child of item.children){assert.equal(await page.locator(`[role="menu"] [data-ribbon-command="${child.id}"]`).count(),1,`${child.id} missing`);submenuEntries++;}
   await page.keyboard.press('Escape');
  }
  inventory.push({tab:tab.id,groups:tab.groups.length,controls,submenuEntries});
  await page.screenshot({path:out+`slides-ribbon-${tab.id.toLowerCase().replace(/ /g,'-')}.png`,fullPage:true});
 }
 assert.deepEqual(errors,[]);
 const report={inventory,expected:slidesRibbonInventory(),unreachable,errors,scope:'Rendered menu inventory only; visibility is not functional parity evidence.'};
 writeFileSync(out+'slides-ribbon-browser-report.json',JSON.stringify(report,null,2));
 assert.deepEqual(unreachable,[],'Every catalog submenu must be inspectable');
 console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill();}
