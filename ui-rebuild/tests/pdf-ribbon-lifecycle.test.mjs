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

const {PdfAreaOverlay}=await import('../src/PdfAreaOverlay.tsx');
function overlayHarness(){
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),rectangles=[],captured=new Set(),captures=[];let disabled=false,tool={kind:'highlight',color:'Yellow'};
 const render=()=>act(()=>root.render(createElement(PdfAreaOverlay,{tool,disabled,onRect:rect=>rectangles.push([...rect])})));render();
 const overlay=host.querySelector('.pdf-area-overlay');overlay.getBoundingClientRect=()=>({left:10,top:20,right:210,bottom:120,x:10,y:20,width:200,height:100,toJSON(){return{}}});overlay.setPointerCapture=id=>{captured.add(id);captures.push(id)};overlay.hasPointerCapture=id=>captured.has(id);overlay.releasePointerCapture=id=>captured.delete(id);
 const event=(type,id,x=30,y=40)=>act(()=>{const event=new dom.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button:0});Object.defineProperty(event,'pointerId',{value:id});overlay.dispatchEvent(event)});
 return{host,rectangles,captures,captured,event,changeTool(next){tool=next;render()},disable(){disabled=true;render()},close(){act(()=>root.unmount());host.remove()}};
}
test('area drag accepts only its owning pointer, including competing down/up/cancel/lost-capture events',()=>{
 const h=overlayHarness();try{
  h.event('pointerdown',1);h.event('pointerdown',2,170,100);assert.deepEqual(h.captures,[1]);
  h.event('pointermove',2,180,110);assert.equal(h.host.querySelector('.pdf-area-preview'),null);h.event('pointerup',2,180,110);h.event('pointercancel',2);h.event('lostpointercapture',2);assert.deepEqual(h.rectangles,[]);assert.equal(h.captured.has(1),true);
  h.event('pointermove',1,90,80);assert.equal(h.host.querySelector('.pdf-area-preview').style.width,'60px');h.event('pointerup',1,90,80);assert.deepEqual(h.rectangles,[[20,20,80,60]]);assert.equal(h.captured.size,0);
 }finally{h.close()}
});
test('owner cancellation and becoming disabled during a drag cannot create an annotation',()=>{
 const h=overlayHarness();try{
  for(const type of ['pointercancel','lostpointercapture']){h.event('pointerdown',1);h.event('pointermove',1,90,80);h.event(type,1);h.event('pointerup',1,90,80);assert.deepEqual(h.rectangles,[]);assert.equal(h.host.querySelector('.pdf-area-preview'),null)}
  h.event('pointerdown',1);h.event('pointermove',1,90,80);h.disable();h.event('pointerup',1,90,80);assert.deepEqual(h.rectangles,[]);assert.equal(h.captured.size,0);
 }finally{h.close()}
});

test('changing drawing mode cancels an active gesture; a note click still requires the owning pointer',()=>{
 const h=overlayHarness();try{h.event('pointerdown',1);h.event('pointermove',1,90,80);h.changeTool({kind:'note',color:'Yellow'});h.event('pointerup',1,90,80);assert.deepEqual(h.rectangles,[]);assert.equal(h.captured.size,0);assert.equal(h.host.querySelector('.pdf-area-preview'),null);h.event('pointerdown',3);h.event('pointermove',3,90,80);assert.equal(h.host.querySelector('.pdf-area-preview'),null);h.event('pointerup',4,90,80);assert.deepEqual(h.rectangles,[]);h.event('pointerup',3,90,80);assert.deepEqual(h.rectangles,[[80,60,80,60]])}finally{h.close()}
});
