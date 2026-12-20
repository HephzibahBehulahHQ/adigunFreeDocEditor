import {chooseBrowserSave} from './fixtures/manual-save-actions.mjs';
import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const out=fileURLToPath(new URL('../work/browser/ribbon-layout/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.RIBBON_URL||'http://127.0.0.1:4173/#studio';
const executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);if(!executablePath)throw Error('Chromium is required.');
let server,browser;const errors=[],geometry=[],checks=[];
try{
 if(!process.env.RIBBON_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview exited');try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Preview startup timed out');}
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 for(const [kind,name] of [['docs','Adigun Docs Quick Start Guide.docx'],['sheets','Adigun Sheets Quick Start Guide.xlsx'],['slides','Adigun Slides Quick Start Guide.pptx'],['pdf','Adigun PDF Quick Start Guide.pdf']]){
  const page=await browser.newPage({viewport:{width:2027,height:1000}});page.on('pageerror',error=>errors.push(String(error)));await seedWorkspacePage(page,address,{guestStatus:!process.env.RIBBON_URL});await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:name}).click();await page.locator('.office-ribbon').waitFor();
  const nav=page.locator('.ribbon-menu nav');assert.match(await page.locator('.menu-button').innerText(),/^☰\s+File$/);
  assert.equal(await page.locator('.window-controls .sign-in').count(),1);assert.equal(await page.locator('.ribbon-menu .ai-pill').count(),0);assert.equal(await nav.getByRole('button',{name:'Adigun AI',exact:true}).count(),1);
  // Slides follows its supplied reference crop; other products retain their documented density.
  assert.equal(await nav.locator('button').first().evaluate(element=>getComputedStyle(element).fontSize),kind==='slides'?'16px':'14px');
  if(kind==='pdf'&&await page.getByRole('button',{name:'Load Sample PDF',exact:true}).count()){await page.getByRole('button',{name:'Load Sample PDF',exact:true}).click();await page.locator('.pdf-source-paper canvas:not([hidden])').waitFor()}
  for(const width of [2027,1440,1024]){
   await page.setViewportSize({width,height:1000});
   for(const tab of ['Home','Insert']){
    const trigger=nav.getByRole('button',{name:tab,exact:true});if(!await trigger.count())continue;await trigger.click();await page.locator('.office-ribbon').evaluate(element=>{element.scrollLeft=0});
    const metrics=await page.locator('.office-ribbon').evaluate(element=>{const groups=[...element.querySelectorAll(':scope > [data-ribbon-group]')].map(group=>{const box=group.getBoundingClientRect();const caption=group.querySelector('.office-ribbon-group-label').getBoundingClientRect();return {id:group.dataset.ribbonGroup,left:box.left,right:box.right,captionTop:caption.top,items:[...group.querySelector('.office-ribbon-items').children].map(item=>{const r=item.getBoundingClientRect();return {id:item.dataset.ribbonCommand??item.querySelector('[data-ribbon-command]')?.dataset.ribbonCommand,x:r.x,right:r.right,top:r.top,bottom:r.bottom}})}});return {viewport:window.innerWidth,width:element.clientWidth,content:element.scrollWidth,documentWidth:document.documentElement.scrollWidth,groups}});
    assert.ok(metrics.documentWidth<=width+1,`${kind}/${tab}/${width}: whole page overflows`);
    if(width===2027)assert.ok(metrics.content<=metrics.width+1,`${kind}/${tab}: required ribbon controls clipped at reference width`);
    for(let i=0;i<metrics.groups.length;i++){const group=metrics.groups[i];if(i)assert.ok(group.left>=metrics.groups[i-1].right-1,`${kind}/${tab}: groups overlap`);for(const item of group.items){assert.ok(item.x>=group.left-1&&item.right<=group.right+1,`${kind}/${tab}/${group.id}/${item.id}: control crosses group boundary`);assert.ok(item.bottom<=group.captionTop+1,`${kind}/${tab}/${group.id}/${item.id}: control overlaps group caption`)}}
    geometry.push({kind,tab,width,content:metrics.content,groups:metrics.groups.length});
    await page.screenshot({path:out+`${kind}-${tab.toLowerCase()}-${width}.png`,clip:{x:0,y:0,width,height:Math.ceil((await page.locator('.office-ribbon').boundingBox()).y+(await page.locator('.office-ribbon').boundingBox()).height+2)}});
   }
  }
  await page.setViewportSize({width:2027,height:1000});await nav.getByRole('button',{name:'Home',exact:true}).click();
  if(kind==='sheets')assert.equal(await page.locator('.sheets-ribbon-quick-actions').count(),0,'Only one genuine worksheet ribbon should appear');
  if(kind==='docs'){
   assert.equal(await page.locator('.office-ribbon .docs-shading-control').count(),0);assert.equal(await page.locator('.office-ribbon .docs-borders-control').count(),0);assert.equal(await page.locator('.docs-reference-style-preview').count(),2);assert.equal(await page.locator('.office-ribbon .docs-style-gallery').count(),0);
   const editor=page.locator('.document-editor');await editor.waitFor();await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);
   const before=await editor.evaluate(element=>element.editor.getHTML());await editor.evaluate(element=>element.editor.commands.setTextSelection({from:1,to:5}));
   for(const label of ['Shading','Borders']){
    const trigger=page.getByRole('button',{name:label+' options',exact:true});await trigger.click();const popup=page.getByRole('dialog',{name:label+' options',exact:true});await popup.waitFor();
    const rect=await popup.boundingBox();assert.ok(rect.x>=0&&rect.x+rect.width<=2028&&rect.y>=0&&rect.y+rect.height<=1001,'Formatting popup stays on screen');
    if(label==='Shading'){await popup.getByLabel('Paragraph Shading',{exact:true}).selectOption('rgb(255, 242, 204)');assert.equal(await editor.evaluate(element=>element.editor.state.doc.firstChild.attrs.backgroundColor),'rgb(255, 242, 204)')}
    else{await popup.getByLabel('New border width in points',{exact:true}).fill('2');await popup.getByLabel('New border colour',{exact:true}).fill('red');await popup.getByLabel('New border style',{exact:true}).selectOption('dashed');await popup.getByLabel('Borders',{exact:true}).selectOption('bottom');assert.equal(await editor.evaluate(element=>element.editor.state.doc.firstChild.attrs.borderBottom),'2pt dashed red')}
    await page.keyboard.press('Escape');assert.equal(await popup.count(),0);assert.equal(await trigger.evaluate(element=>element===document.activeElement),true);await page.locator('.quick-access [aria-label="Undo"]').click();assert.equal(await editor.evaluate(element=>element.editor.getHTML()),before);
   }
   const gallery=page.locator('button[data-ribbon-command="docs.home.styles-gallery"][aria-haspopup="menu"]');await gallery.click();assert.equal(await page.getByRole('menuitemradio').count(),7);await page.getByRole('menuitemradio',{name:'Title',exact:true}).click();assert.equal(await editor.evaluate(element=>element.editor.state.doc.firstChild.attrs.docStyle),'Title');await gallery.click();assert.equal(await page.getByRole('menuitemradio',{name:'Title',exact:true}).getAttribute('aria-checked'),'true');await page.keyboard.press('Escape');await page.locator('.quick-access [aria-label="Undo"]').click();assert.equal(await editor.evaluate(element=>element.editor.getHTML()),before);
   checks.push('Real shading/borders popovers apply formatting, restore focus and retain undo; seven style radio choices apply and expose active state');
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);const report={geometry,checks,errors,scope:'Reference-width/narrow geometry and genuine popup/menu behavior only; not full WPS visual or functional parity.'};writeFileSync(out+'report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill();}
