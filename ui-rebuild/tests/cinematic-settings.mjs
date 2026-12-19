import{chromium}from'playwright-core';import assert from'node:assert/strict';import{writeFile}from'node:fs/promises';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',args:['--no-sandbox']});const r={checks:[],errors:[]};
try{const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>r.errors.push(e.message));await p.goto(process.env.CINEMATIC_BASE_URL??'http://127.0.0.1:4380/');await p.locator('.cine-center').waitFor();
const assertDialogLayout=async()=>{
 const dialog=p.locator('.cine-dialog'),box=await dialog.boundingBox(),viewport=p.viewportSize();
 assert(box&&viewport,'Dialog and viewport must exist');
 assert(box.x>=8&&box.y>=8&&box.x+box.width<=viewport.width-8&&box.y+box.height<=viewport.height-8,'Complete dialog must fit within viewport gutters');
 assert(Math.abs(box.x+box.width/2-viewport.width/2)<=2,'Dialog must be horizontally centred');
 assert(Math.abs(box.y+box.height/2-viewport.height/2)<=2,'Dialog must be vertically centred');
 assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Dialog content must not overflow horizontally');
 await dialog.evaluate(el=>{el.scrollTop=el.scrollHeight});
 const close=await dialog.getByRole('button',{name:'Close',exact:true}).boundingBox();
 assert(close&&close.x>=box.x&&close.y>=box.y&&close.y+close.height<=box.y+box.height,'Close button must stay visible after scrolling long content');
};
for(const size of [{width:1858,height:780},{width:1440,height:900},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
 await p.setViewportSize(size);
 for(const name of ['Films and credits','Try the real document editor','Search this product','Settings']){
  const launcher=p.getByRole('button',{name,exact:true});await launcher.click();await p.locator('.cine-dialog[open]').waitFor();await assertDialogLayout();
  await p.locator('.cine-dialog').getByRole('button',{name:'Close',exact:true}).click();await p.waitForFunction(()=>!document.querySelector('.cine-dialog').open);
  assert(await launcher.evaluate(el=>document.activeElement===el),'Closing must return focus to the dock launcher');
 }
 await p.getByRole('button',{name:'Settings',exact:true}).click();await p.locator('[data-cine-setting=info]').click();await assertDialogLayout();await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.cine-dialog').open);
}
await p.setViewportSize({width:1440,height:900});r.checks.push('All dock content windows and original guide centred/readable at five desktop/phone/landscape sizes; sticky Close remains visible and restores launcher focus');
await p.getByRole('button',{name:'Sound',exact:true}).click();assert.equal(await p.locator('.cine-film').evaluate(v=>v.muted),false);await p.getByRole('button',{name:'Sound',exact:true}).click();assert.equal(await p.locator('.cine-film').evaluate(v=>v.muted),true);r.checks.push('Actual video mute/unmute');
await p.getByRole('button',{name:'Settings',exact:true}).click();await p.locator('[data-cine-setting=theme]').click();await p.getByRole('button',{name:'Light',exact:true}).click();await p.waitForFunction(()=>!document.querySelector('.cine-dialog').open);assert.equal(await p.locator('.cine-entrance').getAttribute('data-theme'),'light');assert.equal(await p.locator('body').getAttribute('data-office-theme'),'light');r.checks.push('Theme updates both cinematic shell and original native preferences');
await p.getByRole('button',{name:'Settings',exact:true}).click();await p.locator('[data-cine-setting=full]').click();await p.waitForFunction(()=>!!document.fullscreenElement);await p.locator('[data-cine-setting=full]').click();await p.waitForFunction(()=>!document.fullscreenElement);await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.cine-dialog').open);r.checks.push('Real fullscreen enter/exit and Settings Escape');
await p.getByRole('button',{name:'Settings',exact:true}).click();await p.locator('[data-cine-setting=info]').click();assert.equal(await p.locator('.cine-original-guide [data-office-lesson]').count(),4);await p.locator('.cine-original-guide [data-office-lesson=sheets]').click();assert.match(await p.locator('#hb-lesson-copy').innerText(),/=SUM\(A1:A2\)/);await p.locator('#hb-show-native-capture').click();await p.locator('#hb-native-capture').waitFor();assert(await p.locator('#hb-native-capture img').evaluate(e=>e.naturalWidth>0));await p.locator('#hb-close-native-capture').click();await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.cine-dialog').open);assert.equal(await p.locator('#landing').count(),1);r.checks.push('All four ORIGINAL office lesson selectors and original native capture preserved on demand; bound original DOM retained without duplicate nodes');
await p.getByRole('button',{name:'Try the real document editor',exact:true}).click();await p.locator('.cine-native-page .document-editor').fill('Project update\nWe completed the first review.');await p.waitForFunction(()=>!document.getElementById('landing').closest('.cine-dialog'));await p.screenshot({path:'/tmp/freedoc-real-native-lesson.png'});assert.deepEqual(r.errors,[]);r.status='passed';}catch(e){r.status='failed';r.failure=String(e.stack);throw e}finally{await writeFile('../development/cinematic-settings-verification.json',JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));await b.close()}
