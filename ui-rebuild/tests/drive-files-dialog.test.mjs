import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {JSDOM} from 'jsdom';

// Import the real TSX component without a shared application build, filesystem output,
// substituted handlers or mocked PDF engine. CSS has no layout role in this DOM test.
const hooks=registerHooks({
 resolve(specifier,context,next){
  try{return next(specifier,context)}catch(error){
   if(error.code!=='ERR_MODULE_NOT_FOUND'||!specifier.startsWith('.')||!context.parentURL?.startsWith('file:'))throw error;
   for(const extension of ['.ts','.tsx']){const url=new URL(specifier+extension,context.parentURL);if(existsSync(fileURLToPath(url)))return next(url.href,context)}throw error;
  }
 },
 load(url,context,next){
  if(url.endsWith('.css'))return {format:'module',source:'export {};',shortCircuit:true};
  if(url.endsWith('.tsx'))return {format:'module',source:ts.transpileModule(readFileSync(fileURLToPath(url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText,shortCircuit:true};
  return next(url,context);
 }
});
const dom=new JSDOM('<!doctype html><body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['File','window','document','navigator','HTMLElement','Element','Node','Text','MutationObserver','getComputedStyle'])Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const {createElement,act}=await import('react');const {createRoot}=await import('react-dom/client');
const {DriveFilesDialog}=await import('../src/DriveFilesDialog.tsx');
const originalFetch=globalThis.fetch;
after(()=>{globalThis.fetch=originalFetch;hooks.deregister();dom.window.close()});
// Only Google HTTP/SDK transport is mocked. The real dialog and its cancellation
// signal execute unchanged; this does not assert live Google authorization.
async function mount(onOpen){
 globalThis.fetch=async url=>{
  if(url==='/api/cloud-config')return Response.json({drive:{clientId:'test-client',apiKey:'',appId:'',status:'configured',pickerConfigured:false,scope:'https://www.googleapis.com/auth/drive.file'}});
  if(String(url).includes('fields=files'))return Response.json({files:[{id:'sample1',name:'sample.txt',mimeType:'text/plain'}]});
  if(String(url).includes('alt=media'))return new Response('actual mocked transport bytes');
  return Response.json({id:'sample1',name:'sample.txt',mimeType:'text/plain',size:'29'});
 };
 window.google={accounts:{oauth2:{initTokenClient:config=>({requestAccessToken:()=>config.callback({access_token:'test-token',expires_in:3600})}),revoke:()=>{}}}};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);let closed=0;
 await act(async()=>{root.render(createElement(DriveFilesDialog,{mode:'open',onOpen,onClose:()=>closed++}));await new Promise(resolve=>setTimeout(resolve,0));document.querySelector('script[src="https://accounts.google.com/gsi/client"]')?.dispatchEvent(new window.Event('load'));await new Promise(resolve=>setTimeout(resolve,0))});
 const button=label=>[...host.querySelectorAll('button')].find(value=>value.textContent.includes(label));
 for(let i=0;i<20&&[...host.querySelectorAll('button')].find(value=>/^(re)?connect Google Drive$/i.test(value.textContent))?.disabled;i++)await act(async()=>{document.querySelector('script[src="https://accounts.google.com/gsi/client"]')?.dispatchEvent(new window.Event('load'));await new Promise(resolve=>setTimeout(resolve,5))});
 assert.equal([...host.querySelectorAll('button')].find(value=>/^(re)?connect Google Drive$/i.test(value.textContent))?.disabled,false);
 await act(async()=>{[...host.querySelectorAll('button')].find(value=>/^(re)?connect Google Drive$/i.test(value.textContent)).click();await new Promise(resolve=>setTimeout(resolve,5))});
 return {host,button,get closed(){return closed},cleanup:()=>{act(()=>root.unmount());host.remove()}};
}
test('mock Google transport: refused and rejected editor handoffs keep genuine dialog available for retry',async()=>{
 let attempt=0;
 const ui=await mount(async()=>{if(attempt++===0)return false;throw Error('Office data is invalid.')});
 try{
  await act(async()=>{ui.button('sample.txt').click();await new Promise(resolve=>setTimeout(resolve,0))});
  assert.match(ui.host.querySelector('[role=alert]').textContent,/file could not be opened/);assert.equal(ui.closed,0);assert.equal(ui.button('sample.txt').disabled,false);
  await act(async()=>{ui.button('sample.txt').click();await new Promise(resolve=>setTimeout(resolve,0))});
  assert.equal(ui.host.querySelector('[role=alert]').textContent,'Office data is invalid.');assert.equal(ui.closed,0);
 }finally{ui.cleanup()}
});
test('mock Google transport: closing during delayed editor open aborts the forwarded signal and cannot close again',async()=>{
 let signal,resolveOpen;const pending=new Promise(resolve=>resolveOpen=resolve);
 const ui=await mount((_file,value)=>{signal=value;return pending});
 try{
  await act(async()=>{ui.button('sample.txt').click();await new Promise(resolve=>setTimeout(resolve,0))});assert.ok(signal);assert.equal(signal.aborted,false);
  ui.cleanup();assert.equal(signal.aborted,true);
  await act(async()=>{resolveOpen(true);await pending});assert.equal(ui.closed,0);
 }catch(error){if(ui.host.isConnected)ui.cleanup();throw error}
});
test('local-only synced folder mode makes no Google requests and forwards cancellation to the real callback',async()=>{
 let requests=0,signal,resolveOpen;const pending=new Promise(resolve=>resolveOpen=resolve);
 globalThis.fetch=async()=>{requests++;throw Error('Google must not load in synced-folder mode')};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 try{
  await act(async()=>{root.render(createElement(DriveFilesDialog,{mode:'open',localOnly:true,onOpen:()=>{},onClose:()=>{},onLocalOpen:value=>{signal=value;return pending}}));await new Promise(resolve=>setTimeout(resolve,0))});
  assert.equal(host.querySelector('[role=dialog]').getAttribute('aria-label'),'Open from a synced folder');assert.equal(requests,0);
  assert.equal(host.querySelector('a[href="https://drive.google.com"]'),null);assert.ok(!host.textContent.includes('Connect Google Drive'));assert.ok(!host.textContent.includes('Checking website'));
  const trigger=[...host.querySelectorAll('button')].find(button=>button.textContent==='Open from a synced folder');act(()=>trigger.click());assert.ok(signal);assert.equal(signal.aborted,false);
  act(()=>root.unmount());assert.equal(signal.aborted,true);await act(async()=>{resolveOpen();await pending});assert.equal(requests,0);
 }finally{host.remove()}
});
