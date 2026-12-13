import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {nativeAccountServer} from './fixtures/native-account-server.mjs';

const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const checks=[],errors=[];
try{
 for(const panelName of ['Clipboard','Paragraph'])for(const fullscreen of [false,true]){
  const fixture=await nativeAccountServer(new URL('../dist',import.meta.url).pathname);
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  try{
   const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.clock.install();
   await seedWorkspacePage(page,fixture.url+'/#studio');await page.goto(fixture.url+'/#studio',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelector('.studio-trial-status')?.textContent.includes('Guest')&&!document.querySelector('#adigun-suite-root')?.inert);
   await page.locator('.file-main').filter({hasText:'Adigun Docs Quick Start Guide.docx'}).click();
   const editor=page.locator('.document-editor');await editor.waitFor();
   const before=await editor.evaluate(element=>element.editor.getJSON());
   const nav=page.locator('.ribbon-menu nav');
   if(fullscreen){await nav.getByRole('button',{name:'View',exact:true}).click();await page.getByRole('region',{name:'Docs View ribbon',exact:true}).getByRole('button',{name:'Full Screen Mode',exact:true}).click();await page.waitForFunction(()=>!!document.fullscreenElement);}
   await nav.getByRole('button',{name:'Home',exact:true}).click();
   await page.getByRole('button',{name:panelName+' settings',exact:true}).click();
   await page.getByRole('dialog',{name:panelName+' settings',exact:true}).waitFor();
   await fixture.advance(240100);await page.clock.fastForward(240100);await page.clock.resume();
   const gate=page.locator('.studio-trial-gate');await gate.waitFor();
   await page.waitForFunction(()=>!document.fullscreenElement);
   if(panelName==='Paragraph'){assert.equal(await page.locator('.office-ribbon-pending-backdrop').count(),0,'Connected Paragraph draft is discarded on access change');}else if(!fullscreen){assert.equal(await page.locator('.office-ribbon-pending-backdrop').count(),1);assert.equal(await page.locator('.office-ribbon-pending-backdrop').evaluate(element=>element.inert),true);}
   await gate.getByRole('button',{name:'Sign in or create account',exact:true}).click();
   const account=page.locator('[data-account-service]');await account.waitFor();
   await account.getByLabel('Account email',{exact:true}).fill('settings-access@example.test');
   assert.equal(await account.getByLabel('Account email',{exact:true}).inputValue(),'settings-access@example.test');
   assert.deepEqual(await editor.evaluate(element=>element.editor.getJSON()),before);
   await account.getByRole('button',{name:'Close account',exact:true}).click();await account.waitFor({state:'hidden'});
   await gate.getByRole('link',{name:'Back to landing',exact:true}).click();
   await page.waitForFunction(()=>location.hash==='#home'&&!document.querySelector('.office-ribbon-pending-backdrop'));
   assert.deepEqual(await editor.evaluate(element=>element.editor.getJSON()),before);
   checks.push({panel:panelName,fullscreen,pendingPanelCannotBlockAccount:true,realPointerAndAccountInput:true,landingDismissesRibbonDraft:true,editorUnchanged:true});
  }finally{await context.close();await fixture.close();}
 }
 assert.deepEqual(errors,[]);mkdirSync(new URL('../work/browser/settings-account-access/',import.meta.url),{recursive:true});writeFileSync(new URL('../work/browser/settings-account-access/report.json',import.meta.url),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({checks,errors}));
}finally{await browser.close();}
