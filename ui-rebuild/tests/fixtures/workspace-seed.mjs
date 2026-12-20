// Explicit feature-test data only. Never imported by the application or shared launchers.
import {makeDoc,isFileDoc} from '../../src/model.ts';

export const workspacePdfIsolationName='Fixture Reference.pdf';
export const workspaceFixtureNames=Object.freeze({
 docs:'Adigun Docs Quick Start Guide.docx',
 sheets:'Adigun Sheets Quick Start Guide.xlsx',
 slides:'Adigun Slides Quick Start Guide.pptx',
 pdf:'Adigun PDF Quick Start Guide.pdf',
});

/** Independent synthetic documents. This function never writes browser storage. */
export function workspaceSeed({kinds=['docs','sheets','slides','pdf'],presentationCases=0,pdfIsolation=false,idPrefix='feature-fixture'}={}){
 if(!Array.isArray(kinds)||new Set(kinds).size!==kinds.length||kinds.some(kind=>!Object.hasOwn(workspaceFixtureNames,kind)))throw Error('Fixture kinds must be distinct supported core modules.');
 if(!Number.isSafeInteger(presentationCases)||presentationCases<0||presentationCases>4)throw Error('Fixture presentation count must be between zero and four.');
 if(typeof idPrefix!=='string'||!/^[a-z][a-z0-9-]{0,63}$/.test(idPrefix))throw Error('Use a synthetic fixture identity prefix.');
 if(typeof pdfIsolation!=='boolean')throw Error('PDF isolation fixture must be explicitly enabled or disabled.');
 const create=(kind,name,id)=>({...makeDoc(kind,name),id:idPrefix+'-'+id,location:'Test fixtures',modified:'Just now'});
 const documents=kinds.map(kind=>create(kind,workspaceFixtureNames[kind],kind));
 if(pdfIsolation)documents.push(create('pdf',workspacePdfIsolationName,'pdf-isolation'));
 for(let index=1;index<=presentationCases;index++)documents.push({...create('slides',`Fixture Presentation ${index}.pptx`,'presentation-'+index),modified:'Yesterday '+index+':00 PM'});
 if(!documents.every(isFileDoc))throw Error('Fixture generation produced invalid native documents.');
 return documents;
}

/** Existing native import format; suitable for an explicit file-picker feature setup. */
export function workspaceSeedImports(options){
 return workspaceSeed(options).map(document=>({name:document.name.replace(/\.[^.]+$/,'.adigun.json'),mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'adigun-native-preview',version:1,document}))}));
}

// The storage transport below is test-only; it uses the real production vault codec.
// Identities are supplied explicitly and are never injected by a shared launcher.
const guestIdentityKey='adigun-private-guest-identity-v1';
const seededTargets=new WeakSet();
const expectedWindowRows=new WeakMap();
const fixtureIdentities=new WeakMap();
const {webcrypto,randomBytes}=await import('node:crypto');
const {readPrivateWorkspace,writePrivateWorkspace,privateWorkspaceStorageKey}=await import('../../src/private-workspace-storage.ts');

export function newGuestFixtureIdentity(){return {scope:randomBytes(32).toString('hex'),key:randomBytes(32).toString('hex')}}
export function installWebCrypto(window){
 Object.defineProperty(window,'crypto',{configurable:true,value:webcrypto});
 if(!window.TextEncoder)window.TextEncoder=TextEncoder;
 if(!window.TextDecoder)window.TextDecoder=TextDecoder;
}
function rememberIdentity(target,identity){
 privateWorkspaceStorageKey(identity.scope);
 if(!/^[0-9a-f]{64}$/.test(identity.key))throw Error('Invalid test fixture encryption key.');
 fixtureIdentities.set(target,{scope:identity.scope,key:identity.key});
}
function windowIdentity(window){
 const identity=fixtureIdentities.get(window)??JSON.parse(window.sessionStorage.getItem(guestIdentityKey)||'null');
 if(!identity)throw Error('No explicit private workspace test identity.');
 return identity;
}
export async function seedWorkspaceWindow(window,{files=workspaceSeed(),identity=newGuestFixtureIdentity(),payload}={}){
 // JSDOM does not expose the browser structuredClone API. Use Node's real implementation.
 window.structuredClone=structuredClone;
 if(seededTargets.has(window))throw Error('A workspace fixture must be installed only once.');
 if(window.sessionStorage.getItem(guestIdentityKey)!==null)throw Error('Refusing to replace an existing guest identity.');
 installWebCrypto(window);installGuestAccountTransport(window);rememberIdentity(window,identity);
 expectedWindowRows.set(window,(payload?.files??files).length);
 window.sessionStorage.setItem(guestIdentityKey,JSON.stringify(identity));
 await writePrivateWorkspace(identity,payload??{version:1,files},{storage:window.localStorage});
 seededTargets.add(window);
 return {...identity};
}
export function workspaceCiphertext(window){return window.localStorage.getItem(privateWorkspaceStorageKey(windowIdentity(window).scope))}
export async function readWorkspaceFiles(window){
 const payload=await readPrivateWorkspace(windowIdentity(window),window.localStorage);
 return payload?.files??[];
}
export async function readWorkspaceJson(window){return JSON.stringify(await readWorkspaceFiles(window))}

/** Install only on this feature-test page, once at the exact requested origin. */
export async function seedWorkspacePage(page,address,{files=workspaceSeed(),identity=newGuestFixtureIdentity(),payload,guestStatus=false}={}){
 if(seededTargets.has(page))throw Error('A workspace fixture must be installed only once.');
 if(typeof page.on==='function')observeWorkspacePage(page);
 const origin=new URL(address).origin;
 if(guestStatus)await installGuestStatusTransport(page,address);
 const memory=new Map(),storage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)};
 await writePrivateWorkspace(identity,payload??{version:1,files},{storage});
 rememberIdentity(page,identity);
 const key=privateWorkspaceStorageKey(identity.scope),ciphertext=memory.get(key);
 await page.addInitScript(({origin,identity,key,ciphertext,guestIdentityKey})=>{
  if(location.origin!==origin)return;
  // Session identity survives same-tab reload; absence alone must not reset an old vault.
  // The test-only one-shot marker survives explicit logout/identity rotation too.
  const marker='adigun-test-fixture-installed:'+origin;
  if(sessionStorage.getItem(marker)!==null)return;
  sessionStorage.setItem(marker,'1');
  if(sessionStorage.getItem(guestIdentityKey)!==null||localStorage.getItem(key)!==null)throw Error('Refusing to overwrite an existing workspace fixture.');
  sessionStorage.setItem(guestIdentityKey,JSON.stringify(identity));
  localStorage.setItem(key,ciphertext);
 },{origin,identity,key,ciphertext,guestIdentityKey});
 seededTargets.add(page);
 return {...identity};
}
export async function readWorkspacePage(page){
 await pendingResponses.get(page);
 let identity=fixtureIdentities.get(page);
 if(!identity&&typeof page.evaluate!=='function')throw Error('No explicit private workspace page identity.');
 if(!identity){identity=await page.evaluate(key=>JSON.parse(sessionStorage.getItem(key)||'null'),guestIdentityKey);if(identity)rememberIdentity(page,identity)}
 if(!identity)throw Error('No explicit private workspace page identity.');
 const key=privateWorkspaceStorageKey(identity.scope),raw=await page.evaluate(key=>localStorage.getItem(key),key);
 const payload=await readPrivateWorkspace(identity,{getItem:()=>raw});
 return payload?.files??[];
}
export async function readWorkspacePageJson(page){return JSON.stringify(await readWorkspacePage(page))}

const observedPages=new WeakSet(),pendingResponses=new WeakMap();
/** Observe real account responses in the Node driver; signed keys never enter storage. */
export function observeWorkspacePage(page){
 if(observedPages.has(page))return;
 observedPages.add(page);
 page.on('response',response=>{
  if(new URL(response.url()).pathname!=='/api/account'||!response.ok())return;
  const pending=(async()=>{try{const payload=await response.json();
   if(payload.step==='signed-in'&&/^[0-9a-f]{64}$/.test(payload.storageScope)&&/^[0-9a-f]{64}$/.test(payload.storageKey))rememberIdentity(page,{scope:payload.storageScope,key:payload.storageKey});
  }catch{/* Non-JSON transport errors remain application failures, not fixture fallbacks. */}})();
  pendingResponses.set(page,pending);
 });
}
export async function evaluateWorkspaceFiles(page,selector,argument){return selector(await readWorkspacePage(page),argument)}
export async function waitForWorkspaceFiles(page,predicate,argument,{timeout=30000}={}){
 const deadline=Date.now()+timeout;
 do{if(await predicate(await readWorkspacePage(page),argument))return;await page.waitForTimeout(50)}while(Date.now()<deadline);
 throw Error('Timed out waiting for the actual decrypted workspace file assertion.');
}
export async function decryptWorkspacePageCiphertext(page,raw){
 await pendingResponses.get(page);
 const identity=fixtureIdentities.get(page);
 if(!identity)throw Error('No observed private workspace identity.');
 const payload=await readPrivateWorkspace(identity,{getItem:()=>raw});return payload?.files??[];
}

/** Capture a source vault in Node before an owner boundary; never adopt it automatically. */
export async function captureWorkspaceSource(page){
 await readWorkspacePage(page);
 const identity={...fixtureIdentities.get(page)};
 const key=privateWorkspaceStorageKey(identity.scope),raw=await page.evaluate(key=>localStorage.getItem(key),key);
 const payload=await readPrivateWorkspace(identity,{getItem:()=>raw});
 return {identity,files:structuredClone(payload?.files??[]),savedFiles:structuredClone(payload?.savedFiles??payload?.files??[])};
}
export async function readCapturedWorkspacePayload(page,capture){
 const key=privateWorkspaceStorageKey(capture.identity.scope),raw=await page.evaluate(key=>localStorage.getItem(key),key);
 return await readPrivateWorkspace(capture.identity,{getItem:()=>raw});
}
export async function readCapturedWorkspaceSource(page,capture){
 const payload=await readCapturedWorkspacePayload(page,capture);
 return payload?.files??[];
}

/** Explicit user-level native import only AFTER proving that the new member is empty. */
export async function importIntoEmptyMemberWorkspace(page,file,{kind='docs'}={}){
 const assert=(await import('node:assert/strict')).default;
 await page.waitForFunction(()=>document.querySelector('#adigun-suite-root')&&!document.querySelector('#adigun-suite-root').inert);
 await page.getByLabel('Open document file',{exact:true}).waitFor({state:'attached'});
 assert.equal(await page.locator('.file-main').count(),0,'A newly verified member must not inherit Guest recent files.');
 assert.equal(await page.locator('.document-editor,.spreadsheet,.slides-stage,.pdf-source-stage').count(),0,'Guest private editor instances must be unmounted at the owner boundary.');
 await page.getByLabel('Open document file',{exact:true}).setInputFiles(file);
 await page.locator({docs:'.document-editor',sheets:'[data-sheet-grid]',slides:'.slides-stage',pdf:'.pdf-source-stage'}[kind]).waitFor();
 if(kind==='docs'){
  const editor=page.locator('.document-editor'),before=await editor.evaluate(element=>element.editor.getJSON());
  assert.equal(await editor.evaluate(element=>element.editor.can().undo()),false,'An explicit member import starts a fresh Docs Undo instance.');
  await page.locator('.quick-access [aria-label="Undo"]').click();
  assert.deepEqual(await editor.evaluate(element=>element.editor.getJSON()),before,'The physical Undo button cannot change a fresh imported document.');
  assert.equal(await editor.evaluate(element=>element.editor.can().undo()),false);
 }else assert.equal(await page.locator('.quick-access [aria-label="Undo"]').isDisabled(),true,'An explicit member import starts a fresh Undo instance.');
}


/** Explicit logical-DOM transport only: never authenticates a member or starts a trial. */
export function installGuestAccountTransport(window){
 if(typeof window.fetch==='function')return;
 window.fetch=async(url,options)=>{
  const request=JSON.parse(options.body);
  if(url!=='/api/account'||request.step!=='guest'||request.allowStart!==false||options.credentials!=='same-origin')throw Error('The feature DOM fixture permits only non-starting Guest status reads.');
  return {ok:true,json:async()=>({step:'guest',remainingMs:0})};
 };
}

/** Await the real decrypted workspace mount, not an arbitrary crypto delay. */
export async function waitForWorkspaceWindow(window,{rows=expectedWindowRows.get(window),timeout=10000}={}){
 if(!Number.isSafeInteger(rows)||rows<0)throw Error('An explicit expected fixture row count is required.');
 const deadline=Date.now()+timeout;
 do{
  const document=window.document;
  if(document.querySelector('[aria-label="Open document file"]')&&document.querySelectorAll('.file-row').length===rows)return;
  await new Promise(resolve=>setTimeout(resolve,20));
 }while(Date.now()<deadline);
 throw Error('Timed out awaiting '+rows+' decrypted fixture rows: '+window.document.body.textContent.slice(-1500));
}


/** Explicit self-hosted Vite feature fixture only; real Worker/live tests never opt in. */
export async function installGuestStatusTransport(page,address){
 const origin=new URL(address);
 if(origin.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(origin.hostname))throw Error('Guest status fixture requires an explicit HTTP loopback preview.');
 const endpoint=origin.origin+'/api/account';
 await page.route(endpoint,async route=>{
  const request=route.request();
  if(request.method()!=='POST')return route.fallback();
  let body;try{body=JSON.parse(request.postData()??'')}catch{return route.fallback()}
  if(!body||Object.keys(body).sort().join(',')!=='allowStart,step'||body.step!=='guest'||body.allowStart!==false)return route.fallback();
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({step:'guest',remainingMs:0})});
 });
}

/** Native HTML reparsing may canonicalize CSS spelling, never document semantics. */
export async function assertDocsNativeImportEquivalent(page,expected,actual){
 const assert=(await import('node:assert/strict')).default;
 const normalized=await page.evaluate(({expected,actual})=>{
  const normalize=value=>{
   const copy=structuredClone(value),colors=[];
   const visit=node=>{
    for(const mark of node.marks??[])if(mark.type==='textStyle'&&typeof mark.attrs?.color==='string'&&mark.attrs.color){
     const probe=document.createElement('span');probe.style.color=mark.attrs.color;
     if(!probe.style.color)throw Error('The native import contains an invalid explicit CSS color.');
     colors.push({text:node.text,source:mark.attrs.color,canonical:probe.style.color});
     mark.attrs.color=probe.style.color;
    }
    for(const child of node.content??[])visit(child);
   };
   visit(copy);return {json:copy,colors};
  };
  return {expected:normalize(expected),actual:normalize(actual)};
 },{expected,actual});
 assert.deepEqual(normalized.actual.json,normalized.expected.json,'Explicit native import must preserve all content and attributes; only equivalent CSS color spelling may differ.');
 assert.deepEqual(normalized.actual.colors.map(({text,canonical})=>({text,canonical})),normalized.expected.colors.map(({text,canonical})=>({text,canonical})));
 return normalized;
}
