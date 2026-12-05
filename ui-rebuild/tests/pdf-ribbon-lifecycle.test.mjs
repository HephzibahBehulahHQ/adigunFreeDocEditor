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
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','MutationObserver','getComputedStyle'])Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const {createElement,act}=await import('react');const {createRoot}=await import('react-dom/client');
const {PdfRibbon}=await import('../src/PdfRibbon.tsx');
const {samplePdf,readPdf}=await import('../src/pdf-engine.ts');
const {encodePdfSource,decodePdfSource}=await import('../src/pdf-source.ts');
after(()=>{hooks.deregister();dom.window.close()});
const nextTurn=()=>new Promise(resolve=>setImmediate(resolve));
async function settle(){await act(async()=>{for(let turn=0;turn<4;turn++)await nextTurn()})}
async function sampleSource(name='Sample.pdf'){return encodePdfSource(await samplePdf(),name,3)}
function mount(props){
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 let current={tab:'Page',view:{page:1,zoom:100,rotation:0,thumbnails:true},onView:()=>{},onOpen:()=>{},onDownload:()=>{},onPageTool:()=>{},...props};
 act(()=>root.render(createElement(PdfRibbon,current)));
 return {host,render(patch){current={...current,...patch};act(()=>root.render(createElement(PdfRibbon,current)))},unmount(){act(()=>root.unmount());host.remove()}};
}
function startRotation(){
 act(()=>document.querySelector('[data-ribbon-command="pdf-rotate-pages"]').click());
 act(()=>document.querySelector('[data-ribbon-command="pdf-rotate-page-right"]').click());
}

test('real binary edit notifies busy synchronously and clears it once after attachment',async()=>{
 const source=await sampleSource(),busy=[],results=[],component=mount({source,onBusyChange:value=>busy.push(value),onReplaceSource:(...args)=>results.push(args)});
 try{
  startRotation();assert.deepEqual(busy,[true]);assert.equal(results.length,0);assert.equal(component.host.querySelector('[aria-busy="true"]')!==null,true);
  await settle();assert.deepEqual(busy,[true,false]);assert.equal(results.length,1);assert.equal(results[0][1],1);
  assert.equal((await readPdf(decodePdfSource(results[0][0]))).getPage(0).getRotation().angle,90);
  assert.equal(component.host.querySelector('[aria-busy="false"]')!==null,true);
 }finally{component.unmount()}
 assert.deepEqual(busy,[true,false]);
});
test('layout unmount invalidates pending binary edit before its actual promise settles',async()=>{
 const busy=[],results=[],component=mount({source:await sampleSource(),onBusyChange:value=>busy.push(value),onReplaceSource:(...args)=>results.push(args)});
 startRotation();assert.deepEqual(busy,[true]);component.unmount();assert.deepEqual(busy,[true,false]);await settle();assert.deepEqual(busy,[true,false]);assert.equal(results.length,0);
});
test('source replacement suppresses a late result while captured busy owner releases once',async()=>{
 const busy=[],replacementBusy=[],results=[],a=await sampleSource('Original.pdf'),b=await sampleSource('Replacement.pdf'),component=mount({source:a,onBusyChange:value=>busy.push(value),onReplaceSource:(...args)=>results.push(args)});
 try{startRotation();component.render({source:b,onBusyChange:value=>replacementBusy.push(value)});await settle();assert.equal(results.length,0);assert.deepEqual(busy,[true,false]);assert.deepEqual(replacementBusy,[]);assert.equal(component.host.querySelector('[role="alert"]'),null)}finally{component.unmount()}
 assert.deepEqual(busy,[true,false]);
});
test('latest attachment callback is used after a same-source rerender',async()=>{
 const oldResults=[],newResults=[],busy=[],component=mount({source:await sampleSource(),onBusyChange:value=>busy.push(value),onReplaceSource:(...args)=>oldResults.push(args)});
 try{startRotation();component.render({onReplaceSource:(...args)=>newResults.push(args)});await settle();assert.equal(oldResults.length,0);assert.equal(newResults.length,1);assert.deepEqual(busy,[true,false])}finally{component.unmount()}
});
test('parent history rejection surfaces an error and releases busy without an unhandled rejection',async()=>{
 const busy=[],component=mount({source:await sampleSource(),onBusyChange:value=>busy.push(value),onReplaceSource:()=>{throw Error('PDF edit exceeds the binary undo payload budget.')}});
 try{startRotation();await settle();assert.deepEqual(busy,[true,false]);assert.match(component.host.querySelector('[role="alert"]').textContent,/undo payload budget/);assert.equal(component.host.querySelector('[aria-busy="false"]')!==null,true)}finally{component.unmount()}
});
