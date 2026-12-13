import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
/** UI-only audit. Use SLIDES_URL for a coordinated4176 preview; never invokes command leaves. */
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {slidesRibbonTabs} from '../src/slides-ribbon-catalog.ts';
const out=fileURLToPath(new URL('../work/browser/slides-interface/',import.meta.url));mkdirSync(out,{recursive:true});
const executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
let browser,server;
const report={scope:'Rendered interface geometry/focus/inventory. Only Home/Insert supplied reference screenshots establish appearance; other tab/menu details remain reference gaps.',complete:false,pages:[],findings:[],errors:[]};
try{
 if(!executablePath)throw Error('Chromium is required.');
 if(!process.env.SLIDES_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4176','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Slides UI preview exited');try{if((await fetch('http://127.0.0.1:4176/#studio')).ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}if(!ready)throw Error('Slides UI preview startup timed out');}
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:2027,height:1000}});page.on('pageerror',error=>report.errors.push(String(error)));await seedWorkspacePage(page,process.env.SLIDES_URL||'http://127.0.0.1:4176/#studio',{guestStatus:!process.env.SLIDES_URL});await page.goto(process.env.SLIDES_URL||'http://127.0.0.1:4176/#studio',{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:'Adigun Slides Quick Start Guide.pptx'}).click();
 for(const width of [2027,1440,1024]){
  await page.setViewportSize({width,height:1000});const nav=page.locator('.ribbon-menu nav');assert.deepEqual(await nav.locator('button').allTextContents(),slidesRibbonTabs.map(tab=>tab.label));
  for(const tab of slidesRibbonTabs){
   await nav.getByRole('button',{name:tab.label,exact:true}).click();const region=page.getByRole('region',{name:`Slides ${tab.label} ribbon`,exact:true});await region.waitFor();await region.evaluate(el=>el.scrollLeft=0);
   const geometry=await region.evaluate(region=>{
    const rect=element=>{const r=element.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
    const groups=[...region.querySelectorAll('[data-ribbon-group]')].map(group=>({id:group.dataset.ribbonGroup,...rect(group)}));
    const issues=[];
    for(const group of region.querySelectorAll('[data-ribbon-group]')){
     const items=[...group.querySelector('.office-ribbon-items').children];
     for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
      const a=items[i].getBoundingClientRect(),b=items[j].getBoundingClientRect();if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)issues.push({kind:'control-overlap',group:group.dataset.ribbonGroup,first:items[i].dataset.ribbonCommand,second:items[j].dataset.ribbonCommand});
     }
     for(const label of group.querySelectorAll('.office-ribbon-label')){
      const r=label.getBoundingClientRect(),button=label.closest('button').getBoundingClientRect();if(r.width<2||r.height<2)continue;
      const css=getComputedStyle(label);if((css.overflow==='hidden'||css.overflowX==='hidden'||css.overflowY==='hidden')&&(label.scrollWidth>label.clientWidth+1||label.scrollHeight>label.clientHeight+1))issues.push({kind:'clipped-label-text',id:label.closest('button').dataset.ribbonCommand,label:label.textContent,scroll:[label.scrollWidth,label.scrollHeight],client:[label.clientWidth,label.clientHeight]});
      if(r.left<button.left-1||r.right>button.right+1||r.top<button.top-1||r.bottom>button.bottom+1)issues.push({kind:'label-outside-control',id:label.closest('button').dataset.ribbonCommand,label:label.textContent,rect:rect(label),button:rect(label.closest('button'))});
     }
    }
    return {app:rect(document.querySelector('.app')),contentWidth:region.scrollWidth,clientWidth:region.clientWidth,region:rect(region),groups,issues,nav:rect(document.querySelector('.ribbon-menu nav')),navFont:getComputedStyle(document.querySelector('.ribbon-menu nav button')).fontSize,header:rect(document.querySelector('.ribbon-menu')),titlebar:rect(document.querySelector('.window-bar'))};
   });
   if(width===2027&&['Home','Insert'].includes(tab.id))assert.ok(geometry.contentWidth<=geometry.clientWidth+1,tab.id+' controls fit reference viewport');
   report.findings.push(...geometry.issues.map(issue=>({width,tab:tab.id,...issue})));
   if(width===2027&&tab.id==='Home'){
    assert.equal(geometry.titlebar.height,40);assert.equal(geometry.header.height,46);assert.equal(geometry.region.y-geometry.app.y,86);assert.equal(geometry.region.height,98);assert.equal(geometry.navFont,'16px');
    // Native ribbon coordinates exclude the separately authorised corporate shell.
    // Approximate external screenshot anchors; tolerance allows platform text metrics, not exact parity claims.
    for(const [id,x] of [['font',739],['paragraph',1147],['drawing',1525],['editing',1814]])assert.ok(Math.abs(geometry.groups.find(group=>group.id==='slides.home.group.'+id).x-x)<=20,id+' reference anchor');
    const family=await region.getByLabel('Font family',{exact:true}).boundingBox(),bold=await region.getByRole('button',{name:'Bold',exact:true}).boundingBox();assert.ok(bold.y>family.y+family.height-4,'Font styles belong below family/size');assert.ok(family.width>=170,'Long family names must fit');
    assert.equal(await region.getByLabel('Font family',{exact:true}).inputValue(),'');assert.equal(await region.getByLabel('Font size',{exact:true}).inputValue(),'');
    for(const [id,icon] of [['format-painter','paintbrush'],['new-slide','file-plus'],['from-current-slide','square-play'],['delete-slide','trash2'],['section','folder']])assert.equal(await region.locator(`button[data-command-id="slides.home.${id}"] .lucide-${icon}`).count(),1,id+' semantic glyph');
   }
   if(width===2027&&tab.id==='Insert'){
    for(const [top,bottom] of [['adigun-art','smart-graphics'],['action-settings','link'],['object','attachments']]){const first=await region.locator(`button[data-command-id="slides.insert.${top}"]`).first().boundingBox(),second=await region.locator(`button[data-command-id="slides.insert.${bottom}"]`).first().boundingBox();assert.ok(Math.abs(first.x-second.x)<=2&&second.y>first.y,top+' reference stack');}
    assert.equal(await region.locator('button[data-command-id="slides.insert.equation"] .lucide-radical').count(),1);
   }

   await page.screenshot({path:out+`${width}-${tab.id.toLowerCase().replace(/ /g,'-')}.png`,clip:{x:0,y:0,width,height:Math.ceil(geometry.region.y+geometry.region.height+4)}});
   let controls=0,submenuEntries=0;
   for(const group of tab.groups)for(const item of group.items){
    const root=region.locator(`[data-ribbon-command="${item.id}"]`).first();assert.ok(await root.count(),item.id);await root.scrollIntoViewIfNeeded();controls++;
    if(!item.children?.length)continue;
    const trigger=region.locator(`button[data-ribbon-command="${item.id}"][aria-haspopup="menu"]`).last();assert.equal(await trigger.count(),1,item.id+' menu trigger');await trigger.click();const menu=page.getByRole('menu').last();await menu.waitFor();
    const bounds=await menu.boundingBox();if(bounds.x<0||bounds.x+bounds.width>width+1||bounds.y<0||bounds.y+bounds.height>1001)report.findings.push({width,tab:tab.id,kind:'menu-outside-viewport',id:item.id,bounds});
    for(const child of item.children){const entry=menu.locator(`[data-ribbon-command="${child.id}"]`);assert.equal(await entry.count(),1,child.id);submenuEntries++;}
    await page.keyboard.press('Escape');assert.equal(await page.getByRole('menu').count(),0);assert.equal(await trigger.evaluate(el=>document.activeElement===el),true,item.id+' Escape focus');
   }
   report.pages.push({width,tab:tab.id,groups:tab.groups.length,controls,submenuEntries,...geometry});
  }
 }
 // Native color glyphs retain real keyboard focus indication after replacing bare swatches.
 await page.locator('.ribbon-menu nav').getByRole('button',{name:'Home',exact:true}).click();await page.getByRole('textbox',{name:'Slide title',exact:true}).focus();
 await page.waitForFunction(()=>!document.querySelector('[aria-label="Text color"]').disabled);
 const nativeColor=page.getByLabel('Text color',{exact:true});await nativeColor.focus();assert.equal(await nativeColor.evaluate(input=>getComputedStyle(input.closest('label')).outlineWidth),'2px');
 await page.keyboard.press('Tab');await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Text highlight color');assert.equal(await page.getByLabel('Text highlight color',{exact:true}).evaluate(input=>getComputedStyle(input.closest('label')).outlineWidth),'2px');
 report.nativeColorKeyboardFocus=true;
 assert.deepEqual(report.errors,[]);report.complete=true;console.log(JSON.stringify({pages:report.pages.length,findings:report.findings,errors:report.errors}));if(process.env.AUDIT_ENFORCE!=='0')assert.deepEqual(report.findings,[]);
}catch(error){report.failure=String(error);throw error}finally{writeFileSync(out+'report.json',JSON.stringify(report,null,2));await browser?.close();if(server?.exitCode===null)await new Promise(resolve=>{const timeout=setTimeout(resolve,2000);server.once('exit',()=>{clearTimeout(timeout);resolve()});server.kill()})}
