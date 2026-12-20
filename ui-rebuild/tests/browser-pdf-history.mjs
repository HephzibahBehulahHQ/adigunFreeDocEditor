import {chooseBrowserSave,chooseNativeSaveAs} from './fixtures/manual-save-actions.mjs';
import {evaluateWorkspaceFiles,waitForWorkspaceFiles} from './fixtures/workspace-seed.mjs';
import {seedWorkspacePage} from './fixtures/workspace-seed.mjs';
/** Run against root's coordinated build; PDF_HISTORY_URL reuses an existing preview. */
import {chromium} from 'playwright-core';
import {PDFDocument} from 'pdf-lib';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const out=fileURLToPath(new URL('../work/browser/',import.meta.url));mkdirSync(out,{recursive:true});
const address=process.env.PDF_HISTORY_URL||'http://127.0.0.1:4173/#studio';
const executablePath=process.env.BROWSER_EXECUTABLE_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
if(!executablePath)throw Error('Chromium is required.');
const storageKey='private-workspace-test-read',firstName='Adigun PDF Quick Start Guide.pdf',secondName='History isolation.pdf',errors=[],checks=[];
let browser,server;
try{
 if(!process.env.PDF_HISTORY_URL){
  server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});
  let ready=false,logs='';server.stdout.on('data',data=>logs+=data);server.stderr.on('data',data=>logs+=data);
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview exited: '+logs);try{if((await fetch(address)).ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,100))}
  if(!ready)throw Error('Preview startup timed out: '+logs);
 }
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.on('pageerror',error=>errors.push(String(error)));
 await seedWorkspacePage(page,address,{guestStatus:!process.env.PDF_HISTORY_URL});await page.goto(address,{waitUntil:'networkidle'});await page.locator('.file-main').filter({hasText:firstName}).click();
 await page.waitForFunction(()=>document.querySelector('.pdf-extracted-text')?.textContent.includes('Project overview'));
 const undo=page.locator('.quick-access [aria-label="Undo"]'),redo=page.locator('.quick-access [aria-label="Redo"]');
 const tab=label=>page.locator('.ribbon-menu nav').getByRole('button',{name:label,exact:true});
 async function position(selected,total){await page.waitForFunction(({selected,total})=>document.querySelector('.pdf-source-stage [role="status"]')?.textContent===`Page ${selected} of ${total}`,{selected,total});await page.waitForFunction(selected=>{const canvas=document.querySelector(`[aria-label="Rendered PDF page ${selected}"]`);return canvas&&!canvas.hidden},selected)}
 async function dirty(wanted){await page.waitForFunction(value=>Boolean(document.querySelector('.window-tab.selected .tab-unsaved'))===value,wanted)}
 async function saved(name=firstName){return evaluateWorkspaceFiles(page,(files,{storageKey,name})=>files.find(file=>file.name===name),{storageKey,name})}
 async function downloadPdf(stem){await tab('Home').click();const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download PDF',exact:true}).click();const download=await pending,path=out+stem+'.pdf';await download.saveAs(path);return readFileSync(path)}
 async function pageCommand(parent,child){await tab('Page').click();if(parent)await page.locator(`[data-ribbon-command="${parent}"]`).click();await page.locator(`[data-ribbon-command="${child}"]`).click()}
 await position(1,3);await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);await dirty(false);
 const baselineFile=await saved(),baseline=Buffer.from(baselineFile.pdfSource.data,'base64');assert.equal((await PDFDocument.load(baseline)).getPageCount(),3);assert.equal(await undo.isDisabled(),true);assert.equal(await redo.isDisabled(),true);
 await pageCommand('pdf-insert-pages','pdf-insert-blank');await position(2,4);await dirty(true);const inserted=await downloadPdf('pdf-history-inserted');assert.equal((await PDFDocument.load(inserted)).getPageCount(),4);
 await undo.click();await position(1,3);await dirty(false);assert.deepEqual(await downloadPdf('pdf-history-baseline-restored'),baseline);assert.equal(await redo.isEnabled(),true);
 await redo.click();await position(2,4);await dirty(true);assert.deepEqual(await downloadPdf('pdf-history-insert-redone'),inserted);
 checks.push('Insert/undo/redo restores exact binary snapshots, page selection, baseline dirty state and redo availability');
 await pageCommand('pdf-rotate-pages','pdf-rotate-page-right');await position(2,4);await page.waitForFunction(()=>{const canvas=document.querySelector('[aria-label="Rendered PDF page 2"]');return canvas&&!canvas.hidden&&canvas.width>canvas.height});
 const rotated=await downloadPdf('pdf-history-rotated');const parsedRotated=await PDFDocument.load(rotated);assert.equal(parsedRotated.getPage(1).getRotation().angle,90);assert.notDeepEqual(rotated,inserted);
 await page.getByRole('button',{name:'View PDF page 4',exact:true}).click();await position(4,4);
 // No input owns the shortcut: a real PDF viewport interaction precedes keyboard undo.
 await page.keyboard.press('Control+z');await position(2,4);assert.deepEqual(await downloadPdf('pdf-history-keyboard-undone'),inserted);
 await page.keyboard.press('Control+Shift+z');await position(4,4);assert.deepEqual(await downloadPdf('pdf-history-keyboard-redone'),rotated);
 checks.push('Binary rotation undo/redo uses keyboard shortcuts and restores each snapshot\'s selected page after navigation');
 await page.locator('.quick-access [aria-label="Save"]').click();await chooseBrowserSave(page);await dirty(false);assert.equal(await undo.isEnabled(),true);
 await undo.click();await position(2,4);await dirty(true);await redo.click();await position(4,4);await dirty(false);
 checks.push('Manual Save preserves undo history; returning to the saved binary/page snapshot clears dirty state');
 const autoSave=page.getByRole('switch',{name:'AutoSave',exact:true});await autoSave.click();assert.equal(await autoSave.getAttribute('aria-checked'),'true');
 await undo.click();await position(2,4);await waitForWorkspaceFiles(page,(files,{storageKey,data})=>files.some(file=>file.name==='Adigun PDF Quick Start Guide.pdf'&&file.pdfSource?.data===data),{storageKey,data:inserted.toString('base64')});await dirty(false);assert.equal(await redo.isEnabled(),true);
 await page.keyboard.press('Control+y');await position(4,4);await waitForWorkspaceFiles(page,(files,{storageKey,data})=>files.some(file=>file.name==='Adigun PDF Quick Start Guide.pdf'&&file.pdfSource?.data===data&&file.page===4),{storageKey,data:rotated.toString('base64')});await dirty(false);assert.equal(await undo.isEnabled(),true);await autoSave.click();
 checks.push('AutoSave persists undone/redone PDF bytes and new baselines while preserving usable history');
 await page.locator('.menu-button').click();const nativePending=page.waitForEvent('download');await page.getByRole('button',{name:'Save As...',exact:true}).click();await chooseNativeSaveAs(page,'Save As...');const nativeDownload=await nativePending,nativePath=out+'pdf-history-edited.adigun.json';await nativeDownload.saveAs(nativePath);
 const native=JSON.parse(readFileSync(nativePath,'utf8'));assert.equal(native.document.pdfSource.data,rotated.toString('base64'));assert.equal(native.document.pdfSource.pageCount,4);assert.equal(native.document.page,4);assert.equal(Object.hasOwn(native.document,'pdfHistory'),false);
 const exported=await downloadPdf('pdf-history-final-export');assert.deepEqual(exported,rotated);assert.equal((await PDFDocument.load(exported)).getPage(1).getRotation().angle,90);
 checks.push('Native download embeds the actual edited source/page and binary export independently parses as four pages with 90-degree rotation');
 await tab('Page').click();page.once('dialog',dialog=>dialog.accept());await page.locator('[data-ribbon-command="pdf-delete-page"]').click();await position(3,3);await dirty(true);
 const deleted=await downloadPdf('pdf-history-deleted');assert.equal((await PDFDocument.load(deleted)).getPageCount(),3);
 await undo.click();await position(4,4);await dirty(false);assert.deepEqual(await downloadPdf('pdf-history-delete-undone'),rotated);
 await redo.click();await position(3,3);assert.deepEqual(await downloadPdf('pdf-history-delete-redone'),deleted);
 await undo.click();await position(4,4);await dirty(false);
 checks.push('Page deletion undo/redo restores exact bytes and selected pages, including returning to the saved binary');
 const second={format:'adigun-native-preview',version:1,document:{...structuredClone(baselineFile),id:'pdf-history-second',name:secondName,page:1}};
 await page.getByLabel('Open document file',{exact:true}).setInputFiles({name:'history-isolation.adigun.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(second))});await page.waitForFunction(()=>document.querySelector('.window-tab.selected .tab-title')?.textContent?.includes('History isolation.pdf'));await position(1,3);assert.equal(await undo.isDisabled(),true);assert.equal(await redo.isDisabled(),true);
 await pageCommand('pdf-insert-pages','pdf-insert-blank');await position(2,4);await undo.click();await position(1,3);assert.equal(await redo.isEnabled(),true);
 await page.locator('.document-tabs .tab-title').filter({hasText:firstName}).click();await position(4,4);assert.equal(await undo.isEnabled(),true);assert.equal(await redo.isEnabled(),true);assert.deepEqual(await downloadPdf('pdf-history-isolation-first'),rotated);
 await page.locator('.document-tabs .tab-title').filter({hasText:secondName}).click();await position(1,3);assert.equal(await undo.isDisabled(),true);assert.equal(await redo.isEnabled(),true);
 checks.push('Separate PDF documents retain independent binary histories and selected pages when switching tabs');
 await page.locator('.document-tabs .tab-title').filter({hasText:firstName}).click();await position(4,4);await pageCommand('pdf-insert-pages','pdf-insert-blank');await position(5,5);await dirty(true);
 await page.getByRole('button',{name:'Close '+firstName,exact:true}).click();const closeDialog=page.getByRole('dialog',{name:'Save changes to '+firstName+'?',exact:true});await closeDialog.waitFor();await closeDialog.getByRole('button',{name:'Discard changes',exact:true}).click();await page.locator('.file-main').filter({hasText:firstName}).click();await position(4,4);await dirty(false);assert.equal(await undo.isDisabled(),true);assert.equal(await redo.isDisabled(),true);assert.deepEqual(await downloadPdf('pdf-history-discard-restored'),rotated);
 checks.push('Close/discard restores the last saved PDF, releases both history stacks and reopens cleanly');
 await page.screenshot({path:out+'pdf-history-browser.png',fullPage:true});assert.deepEqual(errors,[]);
 const report={checks,errors,binaryEvidence:{baselineBytes:baseline.length,editedBytes:rotated.length,editedSha256:createHash('sha256').update(rotated).digest('hex'),pageCount:4,secondPageRotation:90,native:'pdf-history-edited.adigun.json',pdf:'pdf-history-final-export.pdf'},scope:'Bounded per-document binary page history for insert/rotation/deletion, selected-page restoration and save workflows; annotations, text edits and full PDF parity are outside this test.'};
 writeFileSync(out+'pdf-history-browser-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server?.kill()}
