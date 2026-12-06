import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
// Each subprocess loads the real OSS library after selecting its browser capability
// path. OS picker/write transport is mocked explicitly, not cloud authentication.
for(const mode of ['native','fallback'])test(`real browser-fs-access adapter with mock ${mode} OS transport`,()=>{
 const result=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','-e',`
 import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
 const dom=new JSDOM('<body></body>',{url:'https://example.test/'});
 globalThis.document=dom.window.document;globalThis.HTMLInputElement=dom.window.HTMLInputElement;
 globalThis.self=globalThis;globalThis.top=globalThis;globalThis.window=globalThis;
 let cancelled=false,failed=false,writes=[],closed=false,pickerOptions;
 const source=new File(['source bytes'],'example.docx',{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 if('${mode}'==='native'){
 globalThis.showOpenFilePicker=async options=>{pickerOptions=options;if(cancelled)throw new DOMException('cancel','AbortError');return [{getFile:async()=>source}]};
 globalThis.showSaveFilePicker=async options=>{pickerOptions=options;if(cancelled)throw new DOMException('cancel','AbortError');return {createWritable:async()=>new WritableStream({write(chunk){if(failed)throw Error('disk full');writes.push(...chunk)},close(){closed=true}})}};
 }else{
 HTMLInputElement.prototype.click=function(){if(cancelled)this.dispatchEvent(new dom.window.Event('cancel'));else{Object.defineProperty(this,'files',{value:[source]});this.dispatchEvent(new dom.window.Event('change'))}};
 dom.window.HTMLAnchorElement.prototype.click=function(){assert.equal(this.download,'copy.docx');this.dispatchEvent(new dom.window.Event('click'))};
 URL.createObjectURL=()=> 'blob:test';URL.revokeObjectURL=()=>{};
 // Do not wait for the real library's 30-second URL cleanup during this unit test.
 const timer=globalThis.setTimeout;globalThis.setTimeout=(fn,ms,...rest)=>{const handle=timer(fn,ms,...rest);handle.unref?.();return handle};
 }
 const {openSyncedFolderFile,saveSyncedFolderFile}=await import('./src/synced-folder-files.ts');
 assert.equal(await openSyncedFolderFile(['.docx']),source);
 const payload={name:'copy.docx',mimeType:source.type,bytes:new Uint8Array([0,1,2,255])};
 const saved=await saveSyncedFolderFile(payload);assert.equal(saved.status,'${mode}'==='native'?'written':'download-requested');
 if('${mode}'==='native'){assert.deepEqual(writes,[0,1,2,255]);assert.equal(closed,true);assert.equal(pickerOptions.suggestedName,'copy.docx');failed=true;await assert.rejects(saveSyncedFolderFile(payload),/disk full/);failed=false}
 cancelled=true;assert.equal(await openSyncedFolderFile(),undefined);
 if('${mode}'==='native')assert.deepEqual(await saveSyncedFolderFile(payload),{status:'cancelled'});
 await assert.rejects(saveSyncedFolderFile({...payload,name:'../bad.docx'}),/named document/);
 dom.window.close();
 `],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr+result.stdout);
});
