import assert from 'node:assert/strict';
import {test} from 'node:test';
import {workspaceSeed,workspaceSeedImports,workspaceFixtureNames} from './workspace-seed.mjs';
import {isFileDoc} from '../../src/model.ts';

test('explicit synthetic fixtures contain the four independently editable core modules',()=>{
 const one=workspaceSeed(),two=workspaceSeed();
 assert.deepEqual(one.map(document=>document.kind),['docs','sheets','slides','pdf']);
 assert.ok(one.every(isFileDoc));assert.deepEqual(one.map(document=>document.name),Object.values(workspaceFixtureNames));
 assert.equal(new Set(one.map(document=>document.id)).size,4);
 one[0].html='Changed';one[1].cells.A1='Changed';one[2].slides[0].title='Changed';
 assert.notEqual(two[0].html,'Changed');assert.notEqual(two[1].cells.A1,'Changed');assert.notEqual(two[2].slides[0].title,'Changed');
 assert.ok(two[3].pdfSource.data.length>100);
});

test('optional grouping cases and owner identities are explicit and isolated',()=>{
 const a=workspaceSeed({presentationCases:4,idPrefix:'account-a'}),b=workspaceSeed({idPrefix:'account-b'});
 assert.equal(a.length,8);assert.equal(a.filter(document=>document.modified.startsWith('Yesterday')).length,4);
 assert.ok(a.every(document=>!b.some(other=>other.id===document.id)));
 assert.equal(workspaceSeed({kinds:['pdf']}).length,1);
 for(const options of [{kinds:['docs','docs']},{kinds:['ai']},{presentationCases:5},{presentationCases:-1},{idPrefix:'../owner'}])assert.throws(()=>workspaceSeed(options));
});

test('native file imports preserve actual fixture content without storage or application hooks',()=>{
 for(const file of workspaceSeedImports()){
  assert.equal(file.mimeType,'application/json');assert.ok(file.name.endsWith('.adigun.json'));
  const native=JSON.parse(file.buffer.toString());assert.equal(native.format,'adigun-native-preview');assert.equal(native.version,1);assert.ok(isFileDoc(native.document));
 }
});

test('window fixture uses actual encrypted vault, leaves legacy key absent and refuses reseeding',async()=>{
 const {seedWorkspaceWindow,readWorkspaceFiles,workspaceCiphertext}=await import('./workspace-seed.mjs');
 const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value))}};
 const window={localStorage:memory(),sessionStorage:memory()};
 const identity=await seedWorkspaceWindow(window,{files:workspaceSeed({kinds:['docs']})});
 assert.match(identity.scope,/^[a-f0-9]{64}$/);assert.match(identity.key,/^[a-f0-9]{64}$/);
 assert.equal(window.localStorage.getItem('adigun-rebuild-files'),null);
 assert.doesNotMatch(workspaceCiphertext(window),/Quick Start/);
 assert.equal((await readWorkspaceFiles(window))[0].kind,'docs');
 await assert.rejects(seedWorkspaceWindow(window),/only once/);
});

test('page initializer is exact-origin, one-shot, and does not attach to other privacy pages',async()=>{
 const {seedWorkspacePage,readWorkspacePage}=await import('./workspace-seed.mjs');
 let initializer,argument;const data=new Map();
 const page={addInitScript:async(fn,arg)=>{initializer=fn;argument=arg},evaluate:async(fn,key)=>data.get(key)??null};
 await seedWorkspacePage(page,'https://feature.test/rebuild/',{files:workspaceSeed({kinds:['sheets']})});
 assert.equal(argument.origin,'https://feature.test');assert.equal(argument.guestIdentityKey,'adigun-private-guest-identity-v1');
 data.set(argument.key,argument.ciphertext);
 assert.equal((await readWorkspacePage(page))[0].kind,'sheets');
 await assert.rejects(seedWorkspacePage(page,'https://feature.test'),/only once/);
 await assert.rejects(readWorkspacePage({}),/No explicit/);
 assert.ok(initializer.toString().includes('location.origin!==origin'));
});

test('actual initializer preserves reload writes and leaves other origins and contexts empty',async()=>{
 const {runInNewContext}=await import('node:vm');
 const {seedWorkspacePage}=await import('./workspace-seed.mjs');
 let initializer,fixture;
 const page={addInitScript:async(fn,arg)=>{initializer=fn;fixture=arg}};
 await seedWorkspacePage(page,'https://fixture.test/rebuild/');
 const memory=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))}};
 const localStorage=memory(),sessionStorage=memory();
 const invoke=origin=>runInNewContext('('+initializer.toString()+')(fixture)',{location:{origin},localStorage,sessionStorage,fixture});
 invoke('https://unrelated.test');assert.equal(localStorage.getItem(fixture.key),null);
 invoke('https://fixture.test');assert.equal(localStorage.getItem(fixture.key),fixture.ciphertext);
 localStorage.setItem(fixture.key,'changed by actual app');invoke('https://fixture.test');assert.equal(localStorage.getItem(fixture.key),'changed by actual app');
 // New privacy pages receive no initializer at all; fresh storage stays untouched.
 const fresh=memory();assert.equal(fresh.getItem(fixture.key),null);
});

test('observed signed identities stay in Node while captured Guest source remains separate',async()=>{
 const {seedWorkspacePage,captureWorkspaceSource,readCapturedWorkspaceSource,readWorkspacePage,newGuestFixtureIdentity}=await import('./workspace-seed.mjs');
 const {writePrivateWorkspace,privateWorkspaceStorageKey}=await import('../../src/private-workspace-storage.ts');
 const values=new Map();let listener,initial;
 const page={on:(name,callback)=>{assert.equal(name,'response');listener=callback},addInitScript:async(fn,arg)=>{initial=arg;values.set(arg.key,arg.ciphertext)},evaluate:async(fn,key)=>values.get(key)??null};
 await seedWorkspacePage(page,'https://fixture.test',{files:workspaceSeed({kinds:['docs']})});
 const source=await captureWorkspaceSource(page),member=newGuestFixtureIdentity();
 await writePrivateWorkspace(member,{version:1,files:[]},{storage:{setItem:(key,value)=>values.set(key,value)}});
 listener({url:()=> 'https://fixture.test/api/account',ok:()=>true,json:async()=>({step:'signed-in',storageScope:member.scope,storageKey:member.key})});
 assert.deepEqual(await readWorkspacePage(page),[]);
 assert.deepEqual(await readCapturedWorkspaceSource(page,source),source.files);
 assert.notEqual(initial.identity.scope,member.scope);assert.notEqual(initial.identity.key,member.key);
 assert.ok([...values.keys()].every(key=>key.startsWith('adigun-private-workspace-v1:')));
 assert.ok([...values.values()].every(value=>!value.includes(member.key)));
 assert.ok(values.has(privateWorkspaceStorageKey(member.scope)));
});

test('explicit DOM Guest transport is stable across focus refresh and never authenticates or starts a trial',async()=>{
 const {installGuestAccountTransport}=await import('./workspace-seed.mjs');
 const window={};installGuestAccountTransport(window);
 const options={body:JSON.stringify({step:'guest',allowStart:false}),credentials:'same-origin'};
 for(let refresh=0;refresh<2;refresh++)assert.deepEqual(await(await window.fetch('/api/account',options)).json(),{step:'guest',remainingMs:0});
 for(const request of [{step:'guest',allowStart:true},{step:'verify',code:'123456'},{step:'sign-out'}])await assert.rejects(window.fetch('/api/account',{...options,body:JSON.stringify(request)}),/only non-starting Guest/);
 const custom=async()=>{throw Error('Real fixture failure')},other={fetch:custom};installGuestAccountTransport(other);assert.strictEqual(other.fetch,custom);await assert.rejects(other.fetch(),/Real fixture failure/);
});

test('page Guest status fixture is explicit loopback-only and falls through all member/expiry operations',async()=>{
 const {installGuestStatusTransport}=await import('./workspace-seed.mjs');
 let endpoint,handler,calls=0;
 const page={route:async(url,callback)=>{calls++;endpoint=url;handler=callback}};
 await assert.rejects(installGuestStatusTransport(page,'https://public.example/'),/HTTP loopback/);
 await assert.rejects(installGuestStatusTransport(page,'http://public.example/'),/HTTP loopback/);
 assert.equal(calls,0);
 await installGuestStatusTransport(page,'http://127.0.0.1:4194/rebuild/');assert.equal(endpoint,'http://127.0.0.1:4194/api/account');
 const route=(body,method='POST')=>{const outcome={fallback:0,fulfilled:undefined};return {outcome,request:()=>({method:()=>method,postData:()=>typeof body==='string'?body:JSON.stringify(body)}),fallback:async()=>{outcome.fallback++},fulfill:async value=>{outcome.fulfilled=value}}};
 const guest=route({step:'guest',allowStart:false});await handler(guest);assert.equal(guest.outcome.fallback,0);assert.deepEqual(JSON.parse(guest.outcome.fulfilled.body),{step:'guest',remainingMs:0});assert.equal(guest.outcome.fulfilled.headers,undefined);
 for(const body of [{step:'guest',allowStart:true},{step:'verify',code:'123456'},{step:'sign-out'},{step:'guest',allowStart:false,storageScope:'forbidden'},null,'malformed']){const protected_=route(body);await handler(protected_);assert.equal(protected_.outcome.fallback,1);assert.equal(protected_.outcome.fulfilled,undefined)}
 const get=route({step:'guest',allowStart:false},'GET');await handler(get);assert.equal(get.outcome.fallback,1);
});

test('PDF context isolation requests a distinct second synthetic document without changing default recents',async()=>{
 const {workspacePdfIsolationName}=await import('./workspace-seed.mjs');
 assert.equal(workspaceSeed().filter(file=>file.kind==='pdf').length,1);
 const files=workspaceSeed({pdfIsolation:true}),pdfs=files.filter(file=>file.kind==='pdf');
 assert.equal(files.length,5);assert.equal(pdfs.length,2);assert.notEqual(pdfs[0].id,pdfs[1].id);assert.notEqual(pdfs[0].name,pdfs[1].name);assert.notStrictEqual(pdfs[0].pdfSource,pdfs[1].pdfSource);
 assert.equal(pdfs[1].name,workspacePdfIsolationName);assert.equal(pdfs[1].pdfSource.sourceName,workspacePdfIsolationName);assert.equal(pdfs[0].pdfSource.data,pdfs[1].pdfSource.data);
 pdfs[0].page=2;assert.equal(pdfs[1].page,1);assert.equal(workspaceSeed({pdfIsolation:false}).length,4);assert.throws(()=>workspaceSeed({pdfIsolation:'yes'}));
});

test('native import equivalence accepts CSS color spelling only and rejects content or other attribute changes',async()=>{
 const {JSDOM}=await import('jsdom');
 const {assertDocsNativeImportEquivalent}=await import('./workspace-seed.mjs');
 const dom=new JSDOM('<p></p>'),previous=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'document',{configurable:true,value:dom.window.document});
 try{
  const page={evaluate:async(callback,value)=>callback(value)},expected={type:'doc',content:[{type:'paragraph',attrs:{indent:0},content:[{type:'text',text:'Alpha Beta',marks:[{type:'textStyle',attrs:{color:'#123456',fontSize:'18pt',fontFamily:'Arial'}}]}]}]},actual=structuredClone(expected);
  actual.content[0].content[0].marks[0].attrs.color='rgb(18, 52, 86)';
  const proof=await assertDocsNativeImportEquivalent(page,expected,actual);assert.equal(proof.actual.colors[0].canonical,'rgb(18, 52, 86)');
  for(const alter of [value=>value.content[0].attrs.indent=5,value=>value.content[0].content[0].text='Changed',value=>value.content[0].content[0].marks[0].attrs.fontSize='19pt',value=>value.content[0].content[0].marks[0].attrs.color='#ffffff']){
   const changed=structuredClone(actual);alter(changed);await assert.rejects(assertDocsNativeImportEquivalent(page,expected,changed));
  }
 }finally{if(previous)Object.defineProperty(globalThis,'document',previous);else Reflect.deleteProperty(globalThis,'document');dom.window.close()}
});

test('captured Guest recovery exposes both the unchanged saved baseline and later unsaved open state',async()=>{
 const {seedWorkspacePage,captureWorkspaceSource,readCapturedWorkspacePayload}=await import('./workspace-seed.mjs');
 const {writePrivateWorkspace}=await import('../../src/private-workspace-storage.ts');
 const values=new Map(),page={addInitScript:async(fn,arg)=>values.set(arg.key,arg.ciphertext),evaluate:async(fn,key)=>values.get(key)??null};
 await seedWorkspacePage(page,'http://127.0.0.1:4000',{files:workspaceSeed({kinds:['docs']})});
 const source=await captureWorkspaceSource(page),unsaved=workspaceSeed({kinds:['pdf'],idPrefix:'unsaved-guest'})[0];
 const payload={version:1,files:[...source.files,unsaved],savedFiles:source.savedFiles,dirtyIds:[unsaved.id],open:[unsaved.id],active:unsaved.id};
 await writePrivateWorkspace(source.identity,payload,{storage:{setItem:(key,value)=>values.set(key,value)}});
 const recovered=await readCapturedWorkspacePayload(page,source);assert.deepEqual(recovered,payload);assert.deepEqual(recovered.savedFiles,source.savedFiles);assert.equal(source.files.length,1);assert.equal(recovered.files.length,2);
});
