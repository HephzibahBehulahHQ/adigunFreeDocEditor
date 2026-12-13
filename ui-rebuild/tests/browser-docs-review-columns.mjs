import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const base=fileURLToPath(new URL('..',import.meta.url)),out=base+'/work/browser/';mkdirSync(out,{recursive:true});
const address=process.env.DOCS_URL||'http://127.0.0.1:4185/#studio';let browser,server;const errors=[],checks=[];
try{
 if(!process.env.DOCS_URL){server=spawn(process.execPath,[base+'/node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4185','--strictPort'],{cwd:base,stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Visibility preview exited');try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Visibility preview failed');}
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:2027,height:1000}});page.on('pageerror',e=>errors.push(String(e)));await seedWorkspacePage(page,address,{guestStatus:!process.env.DOCS_URL});await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Docs Quick'}).first().click();const editor=page.locator('.document-editor');await editor.waitFor();

 const snapshot=()=>editor.evaluate(el=>({json:el.editor.getJSON(),undo:el.editor.can().undo(),redo:el.editor.can().redo()}));const original=(await snapshot()).json;
 await editor.click();await page.keyboard.press('Control+End');await page.keyboard.type('REVIEW KEEP');const baseline=await snapshot();assert.notDeepEqual(baseline.json,original);assert.equal(baseline.undo,true);
 const nav=page.locator('.ribbon-menu nav');
 for(const width of [2027,1440,1024]){await page.setViewportSize({width,height:1000});for(const [tab,parentId,leaf,title]of [
 ['Review','docs.review.restrict-editing',null,'Restrict Editing'],
 ['Review','docs.review.track-changes','Track Changes Options','Track Changes Options'],
 ['Page Layout','docs.page-layout.columns','More Columns','More Columns'],
 ['Home','docs.home.font.dialog',null,'Font settings'],
 ['Home','docs.home.paragraph.dialog',null,'Paragraph settings'],
 ['References','docs.references.footnotes.dialog',null,'Footnote and Endnote'],
 ['References','docs.references.captions',null,'Captions'],
 ]){
 await nav.getByRole('button',{name:tab,exact:true}).click();const ribbon=page.getByRole('region',{name:`Docs ${tab} ribbon`,exact:true});const trigger=ribbon.locator(`button[data-ribbon-command="${parentId}"]${leaf?'[aria-haspopup=menu]':''}`).last();await trigger.scrollIntoViewIfNeeded();await trigger.click();if(leaf)await page.getByRole('menuitem',{name:leaf,exact:true}).click();const dialog=page.getByRole('dialog',{name:title,exact:true});await dialog.waitFor();const bounds=await dialog.boundingBox();assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=1000);assert.doesNotMatch(await dialog.innerText(),/not connected|placeholder|developer|not implemented/i);assert.equal(await dialog.getByRole('button',{name:'Apply',exact:true}).isDisabled(),true);
 if(title==='Restrict Editing'){const select=dialog.getByLabel('Permitted editing');assert.deepEqual(await select.locator('option').allTextContents(),['No changes (Read only)','Tracked changes','Comments','Filling in forms']);await select.selectOption('Comments');await dialog.getByLabel('Allow only this type of editing in the document').check();assert.equal(await dialog.getByRole('button',{name:'Start Enforcing Protection',exact:true}).isDisabled(),true);assert.equal(await dialog.getByRole('button',{name:'Stop Protection',exact:true}).isDisabled(),true);}
 if(title==='Track Changes Options'){await dialog.getByLabel('Insertions',{exact:true}).fill('#00ff00');await dialog.getByLabel('Show All Revisions Inline').check();}
 if(title==='More Columns'){await dialog.getByLabel('Number of columns').fill('4');await dialog.getByLabel('Line between',{exact:true}).check();await dialog.getByLabel('Apply to',{exact:true}).selectOption('Selected text');assert.equal(await dialog.getByLabel('Number of columns').inputValue(),'4');}
 // Text/number/color/checkbox drafts never change the editor's undo stack.
 assert.deepEqual(await snapshot(),baseline);const close=dialog.getByRole('button',{name:'Close',exact:true});await close.focus();for(const key of ['Control+z','Control+y','Control+Shift+z','Control+x','Control+v']){await page.keyboard.press(key);assert.deepEqual(await snapshot(),baseline,'Native shortcuts on a settings button cannot edit the document behind it');}
 await page.keyboard.press('Escape');assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);assert.deepEqual(await snapshot(),baseline);await trigger.click();if(leaf)await page.getByRole('menuitem',{name:leaf,exact:true}).click();await page.getByRole('dialog',{name:title,exact:true}).getByRole('button',{name:'Close',exact:true}).click();assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);assert.deepEqual(await snapshot(),baseline);checks.push({width,title});
 }}
 await editor.focus();await page.keyboard.press('Control+z');assert.deepEqual((await snapshot()).json,original,'Ordinary editing Undo remains functional');await page.keyboard.press('Control+Shift+z');assert.deepEqual((await snapshot()).json,baseline.json);assert.deepEqual(errors,[]);writeFileSync(out+'docs-review-columns-report.json',JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({checks:checks.length,errors}));
}finally{await browser?.close();server?.kill()}
