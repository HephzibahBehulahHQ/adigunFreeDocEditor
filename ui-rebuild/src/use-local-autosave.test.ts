import assert from 'node:assert/strict';
import {test} from 'node:test';
import {pathToFileURL} from 'node:url';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {FileDoc} from './model.ts';

// A local source override tests an isolated integration candidate without copying a
// production file. CI always imports the canonical relative hook by default.
const hookUrl=process.env.ADIGUN_AUTOSAVE_HOOK_SOURCE?pathToFileURL(process.env.ADIGUN_AUTOSAVE_HOOK_SOURCE).href:new URL('./useLocalAutosave.ts',import.meta.url).href;
const {useLocalAutosave}=await import(hookUrl);
const file=(value:string)=>({id:'private-fixture-doc',name:'Synthetic.adigun.json',html:value} as FileDoc);
const deferred=()=>{let resolve!:(value?:unknown)=>void,reject!:(reason?:unknown)=>void;const promise=new Promise((yes,no)=>{resolve=yes;reject=no});return {promise,resolve,reject}};

async function harness(persist:(snapshot:FileDoc[])=>Promise<unknown>){
 const dom=new JSDOM('<div id="fixture"></div>',{url:'https://fixture.test/'}),originals=new Map<string,PropertyDescriptor|undefined>();
 const install=(name:string,value:unknown)=>{originals.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{configurable:true,writable:true,value})};
 for(const [name,value]of Object.entries({window:dom.window,document:dom.window.document,navigator:dom.window.navigator,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true}))install(name,value);
 let now=0,sequence=0;const timers=new Map<number,{at:number;callback:()=>unknown}>();
 install('setTimeout',(callback:()=>unknown,delay=0)=>{const id=++sequence;timers.set(id,{at:now+Number(delay),callback});return id});
 install('clearTimeout',(id:number)=>timers.delete(id));
 install('localStorage',{setItem(){throw Error('Private AutoSave must never fall back to global plaintext storage.')}});
 const root=createRoot(dom.window.document.getElementById('fixture')!);let mounted=true;
 let owner=true,files=[file('initial')],dirtyIds=new Set(['private-fixture-doc']),enabled=true;
 const saved:FileDoc[][]=[],failures:string[]=[],writes:FileDoc[][]=[];
 const current=()=>owner;
 const callbacks={onSaved:(snapshot:FileDoc[])=>saved.push(snapshot),onFailure:(message:string)=>failures.push(message),persist:async(snapshot:FileDoc[])=>{writes.push(snapshot);await persist(snapshot)}};
 function Probe(){useLocalAutosave({enabled,files,dirtyIds,...callbacks,current,delayMs:100});return null}
 const render=async()=>{await act(async()=>{root.render(createElement(Probe))})};
 const advance=async(ms:number)=>{await act(async()=>{now+=ms;for(const [id,timer]of [...timers])if(timer.at<=now){timers.delete(id);void timer.callback()}await Promise.resolve()})};
 await render();
 return {
  saved,failures,writes,get files(){return files},get dirty(){return dirtyIds},
  advance,render,invalidateOwner(){owner=false},setEnabled(value:boolean){enabled=value},
  update(value:string){files=[file(value)];dirtyIds=new Set(['private-fixture-doc'])},
  async settle(action:()=>void){await act(async()=>{action();await Promise.resolve();await Promise.resolve()})},
  async unmount(){if(mounted){await act(async()=>root.unmount());mounted=false}},
  async close(){if(mounted){await act(async()=>root.unmount());mounted=false}dom.window.close();for(const [name,descriptor]of [...originals].reverse()){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else Reflect.deleteProperty(globalThis,name)}}
 };
}

test('private AutoSave debounces to one latest async persist and marks clean only after completion',async()=>{
 const pending=deferred(),h=await harness(()=>pending.promise);
 try{
  await h.advance(60);assert.equal(h.writes.length,0);
  h.update('latest private edit');await h.render();await h.advance(99);assert.equal(h.writes.length,0);
  await h.advance(1);assert.equal(h.writes.length,1);assert.equal(h.writes[0][0].html,'latest private edit');assert.equal(h.saved.length,0);assert.equal(h.dirty.size,1);
  await h.settle(()=>pending.resolve());assert.equal(h.saved.length,1);assert.strictEqual(h.saved[0],h.files);assert.deepEqual(h.failures,[]);
 }finally{await h.close()}
});

test('owner invalidation before the debounce deadline refuses all persistence',async()=>{
 const h=await harness(async()=>{});
 try{h.invalidateOwner();await h.advance(100);assert.equal(h.writes.length,0);assert.deepEqual(h.saved,[]);assert.deepEqual(h.failures,[]);assert.equal(h.dirty.size,1)}finally{await h.close()}
});

for(const outcome of ['resolve','reject'] as const)test('owner change during pending persist suppresses '+outcome+' callbacks for the new owner',async()=>{
 const pending=deferred(),h=await harness(()=>pending.promise);
 try{
  await h.advance(100);assert.equal(h.writes.length,1);h.invalidateOwner();h.update('new owner state');await h.render();
  await h.settle(()=>outcome==='resolve'?pending.resolve():pending.reject(Error('old owner failure')));
  assert.deepEqual(h.saved,[]);assert.deepEqual(h.failures,[]);assert.equal(h.files[0].html,'new owner state');assert.equal(h.dirty.size,1);
  await h.advance(100);assert.equal(h.writes.length,1);
 }finally{await h.close()}
});

test('a newer file snapshot while an older persist is pending cannot be marked clean by that completion',async()=>{
 const first=deferred(),h=await harness(snapshot=>snapshot[0].html==='initial'?first.promise:Promise.resolve());
 try{
  await h.advance(100);assert.equal(h.writes.length,1);h.update('newer unsaved edit');await h.render();await h.settle(()=>first.resolve());
  assert.deepEqual(h.saved,[]);assert.equal(h.dirty.size,1);assert.equal(h.files[0].html,'newer unsaved edit');
  await h.advance(100);assert.equal(h.writes.length,2);assert.equal(h.saved.length,1);assert.strictEqual(h.saved[0],h.files);assert.deepEqual(h.failures,[]);
 }finally{await h.close()}
});

test('quota rejection reports the actual failure and retains the dirty private snapshot',async()=>{
 const h=await harness(async()=>{throw new DOMException('Storage quota exceeded','QuotaExceededError')});
 try{
  const original=h.files;await h.advance(100);assert.equal(h.writes.length,1);assert.deepEqual(h.saved,[]);assert.equal(h.failures.length,1);assert.match(h.failures[0],/AutoSave could not save.*remain open and unsaved/);assert.strictEqual(h.files,original);assert.equal(h.dirty.size,1);
  await h.advance(1000);assert.equal(h.writes.length,1,'The same failed snapshot must not retry by itself.');
 }finally{await h.close()}
});

test('disabling before the deadline cancels pending private persistence',async()=>{
 const h=await harness(async()=>{});
 try{h.setEnabled(false);await h.render();await h.advance(100);assert.equal(h.writes.length,0);assert.equal(h.dirty.size,1)}finally{await h.close()}
});


test('unmounting a private workspace suppresses completion callbacks from its pending persist',async()=>{
 const pending=deferred(),h=await harness(()=>pending.promise);
 try{
  await h.advance(100);assert.equal(h.writes.length,1);await h.unmount();
  await h.settle(()=>pending.reject(Error('old private workspace completed after unmount')));
  assert.deepEqual(h.saved,[]);assert.deepEqual(h.failures,[]);assert.equal(h.dirty.size,1);
 }finally{await h.close()}
});
