/** Browser-only ciphertext storage. Callers own identity lifetimes and payload validation. */
export type PrivateWorkspaceIdentity={scope:string;key:string};
const prefix='adigun-private-workspace-v1:';
const hex=/^[0-9a-f]{64}$/;
type Envelope={version:1;scope:string;iv:string;ciphertext:string};
function identitySnapshot(identity:PrivateWorkspaceIdentity):PrivateWorkspaceIdentity{
 if(!identity||typeof identity!=='object')throw Error('Invalid private workspace identity.');
 const {scope,key}=identity;if(typeof scope!=='string'||typeof key!=='string'||!hex.test(scope)||!hex.test(key))throw Error('Invalid private workspace identity.');
 return {scope,key};
}
export function privateWorkspaceStorageKey(scope:string):string{
 if(typeof scope!=='string'||!hex.test(scope))throw Error('Invalid private workspace scope.');
 return prefix+scope;
}
function cryptoProvider(){
 const provider=globalThis.crypto;
 if(!provider?.subtle||typeof provider.getRandomValues!=='function')throw Error('Encrypted workspace storage is unavailable.');
 return provider;
}
function encode(bytes:Uint8Array):string{
 let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);
}
function decode(value:unknown):Uint8Array<ArrayBuffer>{
 if(typeof value!=='string'||!value.length||value.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw Error('Invalid private workspace envelope.');
 let bytes:Uint8Array<ArrayBuffer>;try{bytes=Uint8Array.from(atob(value),char=>char.charCodeAt(0))}catch{throw Error('Invalid private workspace envelope.')}
 if(encode(bytes)!==value)throw Error('Invalid private workspace envelope.');return bytes;
}
function readEnvelope(raw:string,scope:string):{iv:Uint8Array<ArrayBuffer>;ciphertext:Uint8Array<ArrayBuffer>}{
 let value:Envelope;try{value=JSON.parse(raw)}catch{throw Error('Invalid private workspace envelope.')}
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='ciphertext,iv,scope,version'||value.version!==1||value.scope!==scope)throw Error('Invalid private workspace envelope.');
 const iv=decode(value.iv),ciphertext=decode(value.ciphertext);if(iv.length!==12||ciphertext.length<16)throw Error('Invalid private workspace envelope.');return {iv,ciphertext};
}
function additionalData(scope:string){return new TextEncoder().encode(prefix+scope)}
async function importKey(provider:Crypto,key:string){
 const bytes=Uint8Array.from(key.match(/../g)!,pair=>parseInt(pair,16));
 try{return await provider.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['encrypt','decrypt'])}finally{bytes.fill(0)}
}
export async function readPrivateWorkspace(identity:PrivateWorkspaceIdentity,storage:Storage=localStorage):Promise<unknown|undefined>{
 const {scope,key}=identitySnapshot(identity),raw=storage.getItem(privateWorkspaceStorageKey(scope));if(raw===null)return undefined;
 const {iv,ciphertext}=readEnvelope(raw,scope),provider=cryptoProvider(),cryptoKey=await importKey(provider,key);
 try{const plain=await provider.subtle.decrypt({name:'AES-GCM',iv,additionalData:additionalData(scope),tagLength:128},cryptoKey,ciphertext);return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain))}catch{throw Error('Private workspace could not be decrypted.')}
}
export async function writePrivateWorkspace(identity:PrivateWorkspaceIdentity,payload:unknown,options:{current?:()=>boolean;storage?:Storage}={}):Promise<void>{
 const {scope,key}=identitySnapshot(identity),current=options.current;
 const assertCurrent=()=>{if(current&&current()!==true)throw Error('Private workspace changed before saving.');};assertCurrent();
 const storage=options.storage??localStorage,storageKey=privateWorkspaceStorageKey(scope),provider=cryptoProvider();
 let serialized:string|undefined;try{serialized=JSON.stringify(payload)}catch{throw Error('Workspace data cannot be serialized.')}
 if(typeof serialized!=='string')throw Error('Workspace data cannot be serialized.');
 const plain=new TextEncoder().encode(serialized),cryptoKey=await importKey(provider,key),iv=provider.getRandomValues(new Uint8Array(12));
 assertCurrent();const encrypted=await provider.subtle.encrypt({name:'AES-GCM',iv,additionalData:additionalData(scope),tagLength:128},cryptoKey,plain);
 const envelope:Envelope={version:1,scope,iv:encode(iv),ciphertext:encode(new Uint8Array(encrypted))},stored=JSON.stringify(envelope);
 assertCurrent();storage.setItem(storageKey,stored);
}
