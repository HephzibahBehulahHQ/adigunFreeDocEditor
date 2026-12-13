import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
/** Run sequentially after build. This test separates menu visibility from real command evidence. */
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {sheetsRibbonCatalog,sheetsRibbonTabs,sheetsRibbonInventory} from '../src/sheets-ribbon-catalog.ts';
const out=fileURLToPath(new URL('../work/sheets-ribbon-browser/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.SHEETS_RIBBON_URL||'http://127.0.0.1:4173/#studio';
const executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
if(!executablePath)throw Error('Chromium is required. Set BROWSER_EXECUTABLE_PATH.');
let server,browser;const errors=[],actual=[],functional=[];
try{
 if(!process.env.SHEETS_RIBBON_URL){
  server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});
  let logs='';server.stderr.on('data',data=>logs+=data);server.stdout.on('data',data=>logs+=data);
  let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview failed: '+logs);try{const response=await fetch(address);if(response.ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100));}if(!ready)throw Error('Preview did not start: '+logs);
 }
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.on('pageerror',error=>errors.push(String(error)));
 await seedWorkspacePage(page,address,{guestStatus:!process.env.SHEETS_RIBBON_URL});await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Adigun Sheets Quick Start Guide.xlsx'}).first().click();await page.getByLabel('Formula bar',{exact:true}).waitFor();
 const ribbon=page.locator('[data-sheets-ribbon]');
 const selectTab=async tab=>{await page.locator('.ribbon-menu nav').getByRole('button',{name:tab,exact:true}).click();await ribbon.waitFor();};
 const command=id=>ribbon.locator(`[data-ribbon-command="${id}"]`).first();
 const closeMenus=async()=>{if(await page.locator('.office-ribbon-menu').count())await page.keyboard.press('Escape');await page.locator('.office-ribbon-menu').first().waitFor({state:'detached'});};
 const openPath=async path=>{
  await closeMenus();const root=command(path[0].id);const split=ribbon.locator(`[data-ribbon-command="${path[0].id}"][aria-haspopup="menu"]`);if(await split.count())await split.first().click();else await root.click();
  for(let i=1;i<path.length;i++)await page.locator('.office-ribbon-menu').nth(i-1).locator(`[data-ribbon-command="${path[i].id}"]`).click();
 };
 // Every top-level placement and every nested menu entry is measured. Leaves are not invoked here.
 for(const tab of sheetsRibbonTabs){
  await selectTab(tab);const expectedGroups=sheetsRibbonCatalog[tab];
  assert.deepEqual(await ribbon.locator('[data-ribbon-group]').evaluateAll(nodes=>nodes.map(node=>node.dataset.ribbonGroup)),expectedGroups.map(group=>group.id),tab+' groups');
  const record={tab,groups:expectedGroups.length,topControls:0,entries:[]};
  for(const group of expectedGroups)for(const item of [...group.items,...(group.launcher?[group.launcher]:[])]){
   await command(item.id).scrollIntoViewIfNeeded();assert.equal(await command(item.id).isVisible(),true,item.id);record.topControls++;record.entries.push(item.id);
   const visit=async(path,entry)=>{
    if(!entry.children)return;
    await openPath(path);const menu=page.locator('.office-ribbon-menu').nth(path.length-1);
    assert.deepEqual(await menu.locator(':scope > button').evaluateAll(nodes=>nodes.map(node=>node.dataset.ribbonCommand)),entry.children.map(child=>child.id),tab+'/'+entry.id+' submenu');
    for(const child of entry.children){assert.equal(await menu.locator(`[data-ribbon-command="${child.id}"]`).isVisible(),true,child.id);record.entries.push(child.id);}
    for(const child of entry.children)if(child.children)await visit([...path,child],child);
   };
   await visit([item],item);await closeMenus();
  }
  const expected=sheetsRibbonInventory().find(entry=>entry.label===tab).groups.flatMap(group=>group.items.map(item=>item.id));assert.deepEqual([...record.entries].sort(),expected.sort(),tab+' complete nested inventory');actual.push(record);
  await page.screenshot({path:out+'sheets-'+tab.toLowerCase().replace(/\W+/g,'-')+'.png',fullPage:true});
 }
 // Genuine existing handlers: values/formulas, aggregate, fill, clear, history, find and view.
 const chooseRange=async value=>{const box=page.getByLabel('Name box',{exact:true});await box.fill(value);await box.press('Enter');};
 const put=async(key,value)=>{await chooseRange(key);const formula=page.getByLabel('Formula bar',{exact:true});await formula.fill(value);await formula.press('Tab');};
 const expectCell=async(key,value)=>{await page.waitForFunction(({key,value})=>document.querySelector('[aria-label="Cell '+key+'"]')?.value===value,{key,value});};
 const leaf=async(tab,path)=>{await selectTab(tab);await openPath(path.slice(0,-1).map(id=>({id})));await page.locator('.office-ribbon-menu').last().locator(`[data-ribbon-command="${path.at(-1)}"]`).click();};
 await selectTab('Home');await put('W90','4');await put('W91','6');await chooseRange('W90:W91');await leaf('Home',['sheets.autosum','sheets.sum.SUM']);await expectCell('W92','10');functional.push('aggregate-real-formula');
 await chooseRange('W92');assert.equal(await page.getByLabel('Formula bar',{exact:true}).inputValue(),'=SUM(W90:W91)');
 await leaf('Home',['sheets.clear','sheets.clear.contents']);await expectCell('W92','');await page.locator('.quick-access [aria-label="Undo"]').click();await expectCell('W92','10');await page.locator('.quick-access [aria-label="Redo"]').click();await expectCell('W92','');functional.push('clear-contents-undo-redo');
 await put('X90','repeat');await chooseRange('X90:X92');await leaf('Home',['sheets.fill','sheets.fill.down']);await expectCell('X91','repeat');await expectCell('X92','repeat');functional.push('fill-range');
 await leaf('Home',['sheets.find-select','sheets.find.find']);await page.getByLabel('Find cell text',{exact:true}).fill('repeat');await page.getByLabel('Find cell text',{exact:true}).press('Enter');await page.getByLabel('Close sheet search',{exact:true}).click();functional.push('real-find-pane');
 await selectTab('View');await command('sheets.view.gridlines').click();await page.waitForFunction(()=>document.querySelector('[data-sheet-grid]')?.classList.contains('sheet-no-gridlines'));await command('sheets.view.gridlines').click();
 await command('sheets.view.freezeTopRow').click();await page.waitForFunction(()=>document.querySelector('[data-sheet-grid]')?.classList.contains('sheet-freeze-top'));functional.push('gridlines-freeze-view');
 await page.setViewportSize({width:1024,height:768});await selectTab('Home');await command('sheets.find-select').scrollIntoViewIfNeeded();assert.equal(await command('sheets.find-select').isVisible(),true);await page.screenshot({path:out+'sheets-ribbon-1024.png',fullPage:true});assert.deepEqual(errors,[]);
 const report={browser:'Chromium',tabs:actual.length,groups:actual.reduce((n,t)=>n+t.groups,0),topControls:actual.reduce((n,t)=>n+t.topControls,0),allEntries:actual.reduce((n,t)=>n+t.entries.length,0),actual,functional,errors,scope:'Rendered source catalog coverage and listed genuine adapter actions. Not full WPS functionality or current-version visual parity.'};writeFileSync(out+'report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill();}
