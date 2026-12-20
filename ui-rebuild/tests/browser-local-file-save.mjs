import {useDownloadFallback} from './fixtures/manual-save-actions.mjs';
import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {unzipSync} from 'fflate';
const out=fileURLToPath(new URL('../work/browser/local-file-save/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.LOCAL_FILE_SAVE_URL||'http://127.0.0.1:4173/#studio';let server,browser;const errors=[],checks=[];
try{
 if(!process.env.LOCAL_FILE_SAVE_URL){server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview exited');try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Preview failed');}
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox']});
 for(const [kind,name,format,extension]of [['docs','Adigun Docs Quick Start Guide.docx','Word document (.docx)','docx'],['sheets','Adigun Sheets Quick Start Guide.xlsx','Excel workbook (.xlsx)','xlsx'],['slides','Adigun Slides Quick Start Guide.pptx','PowerPoint presentation (.pptx)','pptx'],['pdf','Adigun PDF Quick Start Guide.pdf','PDF document (.pdf)','pdf']]){
  const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});page.on('pageerror',e=>errors.push(String(e)));await seedWorkspacePage(page,address,{guestStatus:!process.env.LOCAL_FILE_SAVE_URL});await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:name}).click();if(kind==='pdf')await page.waitForFunction(()=>/^Page \d+ of \d+$/.test(document.querySelector('.pdf-source-stage > [role="status"]')?.textContent||''));
  async function dialog(){await page.locator('.menu-button').click();await useDownloadFallback(page);await page.getByRole('region',{name:'File menu'}).getByRole('button',{name:'Save to laptop...',exact:true}).click();await page.getByRole('dialog',{name:'Save to your laptop'}).waitFor()}
  await dialog();await page.keyboard.press('Escape');await page.getByRole('dialog',{name:'Save to your laptop'}).waitFor({state:'detached'});assert.equal(await page.locator('.menu-button').evaluate(e=>e===document.activeElement),true);
  await dialog();let pending=page.waitForEvent('download');await page.getByRole('button',{name:format,exact:true}).click();const office=await pending;assert.match(office.suggestedFilename(),new RegExp('\\.'+extension+'$'));await office.saveAs(out+kind+'.'+extension);const bytes=readFileSync(out+kind+'.'+extension);assert.ok(bytes.length>0);if(extension==='docx'||extension==='pptx'||extension==='xlsx'){const zip=unzipSync(bytes);assert.ok(zip['[Content_Types].xml']);assert.ok(zip[extension==='docx'?'word/document.xml':extension==='xlsx'?'xl/workbook.xml':'ppt/presentation.xml'])}if(extension==='pdf')assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
  await dialog();pending=page.waitForEvent('download');await page.getByRole('button',{name:'Adigun editable project (.adigun.json)',exact:true}).click();const native=await pending;await native.saveAs(out+kind+'.adigun.json');const saved=JSON.parse(readFileSync(out+kind+'.adigun.json','utf8'));assert.equal(saved.document.kind,kind);await page.locator('.home-tab').click();await page.locator('input[aria-label="Open document file"]').setInputFiles(out+kind+'.adigun.json');await page.waitForFunction(kind=>document.querySelector('.app')?.getAttribute('data-product')===kind,kind);checks.push({kind,officeDownload:extension,nativeDownload:true,nativeReopen:true,escapeFocus:true});await page.close();
 }
 assert.deepEqual(errors,[]);const report={checks,errors};writeFileSync(out+'report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill()}
