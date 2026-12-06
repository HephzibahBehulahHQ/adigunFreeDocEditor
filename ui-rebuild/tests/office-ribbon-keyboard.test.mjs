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
const runtimeErrors=[];
const dom=new JSDOM('<!doctype html><body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','MutationObserver','getComputedStyle'])Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);globalThis.IS_REACT_ACT_ENVIRONMENT=true;
dom.virtualConsole.on('jsdomError',error=>runtimeErrors.push(String(error)));
const {createElement,act}=await import('react');const {createRoot}=await import('react-dom/client');
const {OfficeRibbon}=await import('../src/OfficeRibbon.tsx');
after(()=>{hooks.deregister();dom.window.close();assert.deepEqual(runtimeErrors,[],'Modal keyboard handlers must not throw')});
test('clean feature panels deliver child React keys and isolate window editor shortcuts',()=>{
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),childKeys=[],windowKeys=[],commands=[];
 const underlying=event=>windowKeys.push(event.key);window.addEventListener('keydown',underlying);
 const groups=[{id:'settings',label:'Settings',items:[{id:'font-settings',label:'Font settings',disabled:true}]}];
 try{
  act(()=>root.render(createElement(OfficeRibbon,{groups,inspectUnavailable:true,onCommand:id=>commands.push(id),renderPlaceholder:()=>createElement('div',null,createElement('button',{onKeyDown:event=>childKeys.push(event.key),'aria-label':'Custom feature tab'},'Font'),createElement('input',{'aria-label':'Draft text'}),createElement('textarea',{'aria-label':'Draft paragraph'}),createElement('input',{type:'checkbox','aria-label':'Draft checkbox'}))})));
  const trigger=host.querySelector('button');act(()=>trigger.click());const dialog=document.querySelector('[role=dialog]'),child=dialog.querySelector('[aria-label="Custom feature tab"]');assert.ok(child);child.focus();
  for(const [key,ctrlKey]of [['ArrowRight',false],['z',true],['x',true],['v',true]])act(()=>child.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,ctrlKey,bubbles:true,cancelable:true})));
  assert.deepEqual(childKeys,['ArrowRight','z','x','v']);assert.deepEqual(windowKeys,[]);assert.deepEqual(commands,[]);
  for(const [selector,blocked] of [['[aria-label="Custom feature tab"]',true],['[aria-label="Draft checkbox"]',true],['[aria-label="Draft text"]',false],['[aria-label="Draft paragraph"]',false]]){const field=dialog.querySelector(selector);field.focus();for(const key of ['z','y','x','v']){const event=new dom.window.KeyboardEvent('keydown',{key,ctrlKey:true,bubbles:true,cancelable:true});act(()=>field.dispatchEvent(event));assert.equal(event.defaultPrevented,blocked,selector+' '+key+' native shortcut policy')}}assert.deepEqual(windowKeys,[]);
  const last=dialog.querySelector('footer button:last-child');last.focus();act(()=>last.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true})));assert.equal(document.activeElement,dialog.querySelector('button'));
  act(()=>document.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})));assert.equal(document.querySelector('[role=dialog]'),null);assert.equal(document.activeElement,trigger);assert.deepEqual(windowKeys,[]);
 }finally{window.removeEventListener('keydown',underlying);act(()=>root.unmount());host.remove()}
});
