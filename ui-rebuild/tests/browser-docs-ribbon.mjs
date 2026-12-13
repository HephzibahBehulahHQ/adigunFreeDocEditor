import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
/** Coordinated root build first. DOCS_URL selects an already-running preview without spawning a server. */
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {docsRibbonTabs,docsRibbonCatalog,docsRibbonCounts} from '../src/docs-ribbon-catalog.ts';
const out=fileURLToPath(new URL('../work/browser/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.DOCS_URL||'http://127.0.0.1:4173/#studio';
const executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
if(!executablePath)throw Error('Chromium is required.');
let server,browser;const errors=[],inventory=[],unreachable=[];
try{
 if(!process.env.DOCS_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview exited');try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Preview startup timed out');}
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:2027,height:1000}});page.on('pageerror',error=>errors.push(String(error)));
 await seedWorkspacePage(page,address,{guestStatus:!process.env.DOCS_URL});await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Docs Quick'}).first().click();
 const nav=page.locator('.ribbon-menu nav');
 assert.deepEqual(await nav.locator('button').allTextContents(),[...docsRibbonTabs]);
 for(const tab of docsRibbonTabs){
  await nav.getByRole('button',{name:tab,exact:true}).click();
  const region=page.getByRole('region',{name:`Docs ${tab} ribbon`,exact:true});await region.waitFor();
  const groups=docsRibbonCatalog[tab];assert.equal(await region.locator('[data-ribbon-group]').count(),groups.length,`${tab} groups`);
  let controls=0,submenuEntries=0,disabledLeaves=0;
  async function inspectChildren(item,level=0){
   if(!item.children?.length)return;
   if(level===0&&['font-family','font-size','change-case','select'].includes(item.control??'')){
    const native=region.locator(`[data-ribbon-control="${item.id}"] select`);assert.equal(await native.count(),1,`${item.id} native selector`);
    for(const child of item.children){const option=native.locator(`option[data-ribbon-command="${child.id}"]`);assert.equal(await option.count(),1,`${child.id} native option missing`);assert.equal(await option.textContent(),child.label);submenuEntries++;}
    assert.equal(await region.locator(`button[data-ribbon-command="${item.id}"][aria-haspopup="menu"]`).count(),0,`${item.id} must not duplicate native dropdown`);return;
   }
   const context=level===0?region:page.locator('[role="menu"]').nth(level-1);
   const trigger=context.locator(`button[data-ribbon-command="${item.id}"][aria-haspopup="menu"]`).last();
   if(!await trigger.count()){unreachable.push({id:item.id,reason:'Missing submenu trigger'});return}
   assert.equal(await trigger.isDisabled(),false,`${item.id} submenu must be inspectable`);await trigger.click();
   const menu=page.locator('[role="menu"]').nth(level);await menu.waitFor();
   for(const child of item.children){
    const entry=menu.locator(`:scope > [data-ribbon-command="${child.id}"]`);assert.equal(await entry.count(),1,`${child.id} missing`);submenuEntries++;
    if(await entry.isDisabled()){disabledLeaves++;assert.ok(await entry.getAttribute('title'),`${child.id} requires unavailable reason`)}
    if(child.children?.length)await inspectChildren(child,level+1);
   }
   await page.keyboard.press('Escape');
   // Renderer Escape may close the entire cascade; reopen parent path only for actual nested siblings.
  }
  for(const group of groups)for(const item of group.items){
   const placement=region.locator(`[data-ribbon-command="${item.id}"]`);assert.ok(await placement.count(),`${item.id} missing`);controls++;
   if(item.children?.length)await inspectChildren(item);
   else{const button=region.locator(`button[data-ribbon-command="${item.id}"]`).first();if(await button.count()&&await button.isDisabled()){disabledLeaves++;assert.ok(await button.getAttribute('title'),`${item.id} requires unavailable reason`)}}
  }
  assert.equal(controls,docsRibbonCounts[tab].visibleControls);assert.equal(submenuEntries,docsRibbonCounts[tab].knownNestedItems);
  inventory.push({tab,groups:groups.length,controls,submenuEntries,disabledLeaves});
  await page.screenshot({path:out+`docs-ribbon-${tab.toLowerCase().replace(/ /g,'-')}.png`,fullPage:true});
 }
 assert.equal(inventory.reduce((sum,item)=>sum+item.controls+item.submenuEntries,0),276);assert.deepEqual(unreachable,[]);
 // Real selection formatting smoke, preserving another paragraph as an isolation check.
 await nav.getByRole('button',{name:'Home',exact:true}).click();
 const editor=page.locator('.document-editor');await editor.waitFor();
 await editor.evaluate(element=>{element.editor.commands.setContent('<p>Format me</p><p>Keep this plain</p>');element.editor.commands.setTextSelection({from:1,to:10})});
 const region=page.getByRole('region',{name:'Docs Home ribbon',exact:true});
 await region.getByLabel('Font family',{exact:true}).selectOption('Arial');await region.getByLabel('Font size',{exact:true}).selectOption('24pt');
 await region.getByRole('button',{name:'Bold',exact:true}).click();
 const format=await editor.evaluate(element=>element.editor.getJSON().content);
 assert.equal(format[0].content[0].text,'Format me');
 assert.ok(format[0].content[0].marks.some(mark=>mark.type==='textStyle'&&mark.attrs.fontFamily==='Arial'&&mark.attrs.fontSize==='24pt'));
 assert.ok(format[0].content[0].marks.some(mark=>mark.type==='bold'));
 assert.equal(format[1].content[0].text,'Keep this plain');assert.equal(format[1].content[0].marks,undefined);
 assert.deepEqual(errors,[]);
 const report={inventory,totalPlacements:276,unreachable,errors,fontSmoke:'Selected text Arial/24pt/Bold; second paragraph unchanged',scope:'Actual Chromium inventory and selected formatting smoke; unavailable commands are not completed functionality or WPS pixel-parity claims.'};
 writeFileSync(out+'docs-ribbon-browser-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill();}
