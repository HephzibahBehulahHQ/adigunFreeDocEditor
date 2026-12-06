import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {docsRibbonCatalog} from '../src/docs-ribbon-catalog.ts';
import {docsMenuAdditions} from '../src/docs-visible-menus.ts';
const base=fileURLToPath(new URL('..',import.meta.url)),out=base+'/work/browser/';mkdirSync(out,{recursive:true});
const address=process.env.DOCS_URL||'http://127.0.0.1:4185/';let browser,server;const errors=[],checks=[];
try{
 if(!process.env.DOCS_URL){server=spawn(process.execPath,[base+'/node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4185','--strictPort'],{cwd:base,stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Visibility preview exited');try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Visibility preview failed');}
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:2027,height:1000}});page.on('pageerror',e=>errors.push(String(e)));await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Docs Quick'}).first().click();const editor=page.locator('.document-editor');await editor.waitFor();
 const snapshot=()=>editor.evaluate(el=>({json:el.editor.getJSON(),undo:el.editor.can().undo(),redo:el.editor.can().redo()}));const initial=await snapshot();
 const nav=page.locator('.ribbon-menu nav');
 if(!process.env.DOCS_GRID_ONLY)for(const width of [2027,1440,1024]){await page.setViewportSize({width,height:1000});for(const [parentId,items] of Object.entries(docsMenuAdditions)){
 const tab=Object.entries(docsRibbonCatalog).find(([,groups])=>groups.some(g=>g.items.some(i=>i.id===parentId)))?.[0];assert.ok(tab);
 const paths=[];function collect(values,path=[]){for(const item of values){if(item.children?.length)collect(item.children,[...path,item]);else paths.push([...path,item])}}collect(items);
 for(const path of paths){await nav.getByRole('button',{name:tab,exact:true}).click();const region=page.getByRole('region',{name:`Docs ${tab} ribbon`,exact:true}),trigger=region.locator(`button[data-ribbon-command="${parentId}"][aria-haspopup="menu"]`).last();await trigger.scrollIntoViewIfNeeded();await trigger.click();for(const item of path)await page.getByRole('menuitem',{name:item.label,exact:true}).click();
 const leaf=path.at(-1);if(leaf.id==='docs.insert.table.insert-table'){await page.getByRole('dialog',{name:'Insert Table',exact:true}).waitFor();await page.keyboard.press('Escape');}else{const dialog=page.getByRole('dialog',{name:leaf.label,exact:true});await dialog.waitFor();assert.doesNotMatch(await dialog.innerText(),/not connected|placeholder|reference gap|developer|not implemented/i);assert.equal(await dialog.getByRole('button',{name:'Apply',exact:true}).isDisabled(),true);await page.keyboard.press('Escape');}
 assert.deepEqual(await snapshot(),initial);checks.push({width,tab,parentId,leaf:leaf.id});}
 }}
 await nav.getByRole('button',{name:'Home',exact:true}).click();await page.getByRole('region',{name:'Docs Home ribbon'}).getByRole('button',{name:'Numbering options',exact:true}).click();await page.getByRole('menuitem',{name:'More Numbering',exact:true}).click();await page.getByRole('menuitem',{name:'Advanced',exact:true}).click();await page.getByRole('dialog',{name:'Advanced',exact:true}).waitFor();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),initial);
 for(const width of [2027,1440,1024]){await page.setViewportSize({width,height:1000});
 // The genuine existing table engine is reused through a keyboard-operable 10×8 picker.
 await nav.getByRole('button',{name:'Insert',exact:true}).click();const insert=page.getByRole('region',{name:'Docs Insert ribbon'});await insert.getByRole('button',{name:'Table options',exact:true}).click();const grid=page.getByRole('grid',{name:'Table size',exact:true});await grid.waitFor();assert.equal(await grid.getByRole('gridcell').count(),80);const rect=await grid.boundingBox();assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=1000,'Table grid stays inside viewport');await page.screenshot({path:out+`docs-table-grid-${width}.png`});await grid.getByRole('gridcell',{name:'1 columns, 1 rows',exact:true}).focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowDown');assert.equal(await grid.getByRole('gridcell',{name:'2 columns, 2 rows',exact:true}).evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Enter');assert.ok((await editor.locator('table').evaluateAll(tables=>tables.map(table=>[...table.rows].map(row=>row.cells.length)))).some(rows=>rows.length===2&&rows.every(columns=>columns===2)));assert.equal(await editor.locator('table').count(),2);await page.locator('.quick-access [aria-label="Undo"]').click();assert.deepEqual((await snapshot()).json,initial.json);await page.locator('.quick-access [aria-label="Redo"]').click();assert.equal(await editor.locator('table').count(),2);await page.locator('.quick-access [aria-label="Undo"]').click();
 checks.push({width,action:'actual-table-insert-undo-redo'});}
 const insert=page.getByRole('region',{name:'Docs Insert ribbon'});
 await insert.getByRole('button',{name:'Table options',exact:true}).click();await page.getByRole('menuitem',{name:'Draw Table',exact:true}).click();await page.getByRole('dialog',{name:'Draw Table',exact:true}).waitFor();assert.equal(await page.getByRole('dialog').getByRole('button',{name:'Apply',exact:true}).isDisabled(),true);await page.keyboard.press('Escape');assert.deepEqual((await snapshot()).json,initial.json);
 await page.screenshot({path:out+'docs-hierarchy-options.png'});
 assert.deepEqual(errors,[]);writeFileSync(out+'docs-hierarchy-report.json',JSON.stringify({checks,errors,scope:'Source-backed menus and draft settings; real existing table engine reused. No complete WPS parity claim.'},null,2));console.log(JSON.stringify({checks:checks.length,errors}));
}finally{await browser?.close();server?.kill()}
