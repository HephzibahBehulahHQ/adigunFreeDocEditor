import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import type {AccountController} from './AccountDialog';
import {productTrials} from './AccountDialog';
import {isFileDoc,type FileDoc} from './model';
import {readPrivateWorkspace,writePrivateWorkspace,type PrivateWorkspaceIdentity} from './private-workspace-storage';

export const guestIdentityStorageKey='adigun-private-guest-identity-v1';
export type PrivateWorkspacePayload={version:1;files:FileDoc[];savedFiles?:FileDoc[];dirtyIds?:string[];open?:string[];active?:string};
export type PrivateWorkspaceBinding={scope:string;initial:PrivateWorkspacePayload;current:()=>boolean;save:(payload:PrivateWorkspacePayload,intentCurrent?:()=>boolean)=>Promise<void>;recover:(payload:PrivateWorkspacePayload)=>Promise<void>};
const pendingWrites=new Map<string,Promise<void>>();
const hex=/^[0-9a-f]{64}$/;
function randomHex(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),byte=>byte.toString(16).padStart(2,'0')).join('')}
function anonymousIdentity(rotate=false):PrivateWorkspaceIdentity{
 try{const raw=sessionStorage.getItem(guestIdentityStorageKey),old=raw?JSON.parse(raw):null;if(old&&hex.test(old.scope)&&hex.test(old.key)){if(!rotate)return old;sessionStorage.setItem(guestIdentityStorageKey+':archived:'+old.scope,raw!)}}catch{}
 const identity={scope:randomHex(),key:randomHex()};try{sessionStorage.setItem(guestIdentityStorageKey,JSON.stringify(identity))}catch{}return identity;
}
function payload(value:unknown):PrivateWorkspacePayload{
 if(value===undefined)return {version:1,files:[]};
 const record=value as PrivateWorkspacePayload;
 if(!record||record.version!==1||!Array.isArray(record.files)||!record.files.every(isFileDoc)||new Set(record.files.map(file=>file.id)).size!==record.files.length)throw Error('This private browser workspace could not be opened. Your stored copy was not changed.');
 if(record.savedFiles!==undefined&&(!Array.isArray(record.savedFiles)||!record.savedFiles.every(isFileDoc)))throw Error('Invalid private workspace recovery data.');
 const ids=new Set(record.files.map(file=>file.id)),open=Array.isArray(record.open)?record.open.filter(id=>typeof id==='string'&&ids.has(id)):[];
 return {version:1,files:record.files,savedFiles:record.savedFiles??record.files,dirtyIds:Array.isArray(record.dirtyIds)?record.dirtyIds.filter(id=>typeof id==='string'&&ids.has(id)):[],open,active:typeof record.active==='string'&&open.includes(record.active)?record.active:'home'};
}
function queueWrite(identity:PrivateWorkspaceIdentity,value:PrivateWorkspacePayload,current:()=>boolean){
 const previous=pendingWrites.get(identity.scope)??Promise.resolve();
 const next=previous.catch(()=>{}).then(()=>writePrivateWorkspace(identity,value,{current}));pendingWrites.set(identity.scope,next);
 void next.finally(()=>{if(pendingWrites.get(identity.scope)===next)pendingWrites.delete(identity.scope)}).catch(()=>{});return next;
}
/** No document state is mounted until its verified owner has been selected and decrypted. */
export function PrivateWorkspaceGate({account,children,empty}:{account:AccountController;children:(binding:PrivateWorkspaceBinding)=>ReactNode;empty:(message:string)=>ReactNode}){
 const guest=useRef<PrivateWorkspaceIdentity|undefined>(undefined),previousMember=useRef<string|undefined>(undefined);
 const member=account.storageStatus==='member'?account.storageIdentity:undefined;
 if(member)previousMember.current=member.scope;
 const guestMode=account.storageStatus==='guest'||!productTrials&&account.storageStatus==='unavailable';
 if(guestMode){if(previousMember.current){guest.current=anonymousIdentity(true);previousMember.current=undefined}else if(!guest.current)guest.current=anonymousIdentity()}
 const identity=member??(guestMode?guest.current:undefined),kind=member?'member':'guest',epoch=account.getPrivacyEpoch();
 const ownerKey=identity?kind+':'+identity.scope:'locked',frame=useRef({ownerKey,epoch});frame.current={ownerKey,epoch};
 const [loaded,setLoaded]=useState<{ownerKey:string;epoch:number;binding?:PrivateWorkspaceBinding;error?:string}>();
 useLayoutEffect(()=>{setLoaded(undefined)},[ownerKey,epoch]);
 useEffect(()=>{
  if(!identity)return;let alive=true;const captured={scope:identity.scope,key:identity.key};
  const current=()=>alive&&frame.current.ownerKey===ownerKey&&frame.current.epoch===epoch&&account.getPrivacyEpoch()===epoch&&(kind==='member'?account.getStorageIdentity()?.scope===captured.scope&&account.getStorageIdentity()?.key===captured.key:!account.getStorageIdentity());
  void (async()=>{try{await pendingWrites.get(captured.scope)?.catch(()=>{});const initial=payload(await readPrivateWorkspace(captured));if(!current())return;setLoaded({ownerKey,epoch,binding:{scope:captured.scope,initial,current,save:(value,intentCurrent)=>queueWrite(captured,value,()=>current()&&(!intentCurrent||intentCurrent())),recover:value=>queueWrite(captured,value,()=>true)}})}catch(error){if(current())setLoaded({ownerKey,epoch,error:error instanceof Error?error.message:'Private browser storage could not be opened.'})}})();
  return()=>{alive=false};
 },[ownerKey,epoch,identity?.key]);
 if(!identity)return <>{empty(account.storageStatus==='checking'?'Checking your private session…':'Sign in to open your private workspace.')}</>;
 if(loaded?.ownerKey!==ownerKey||loaded.epoch!==epoch)return <>{empty('Opening your private workspace…')}</>;
 if(!loaded.binding)return <>{empty(loaded.error??'Private browser storage is unavailable. Your stored files have not been changed.')}</>;
 return <>{children(loaded.binding)}</>;
}
