import {isFileDoc,type FileDoc} from './model.ts';
export type CloudProject={id:string;title:string;revision:number;updatedAt:string;payload?:{format:'adigun-native-preview';version:1;document:FileDoc}};
export type CloudProfile={displayName?:string;avatar?:string};
export async function privateCloudRequest(body:Record<string,unknown>,signal:AbortSignal,current:()=>boolean,fetcher:typeof fetch=fetch):Promise<{projects?:CloudProject[];project?:CloudProject;profile?:CloudProfile}>{
 if(!current())throw Error('The active account changed. Reopen this window.');
 const result=await fetcher('/api/private-cloud',{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.any([signal,AbortSignal.timeout(20000)])});
 let value;try{value=await result.json()}catch{throw Error('Private cloud returned an invalid response. Your device copy is unchanged.')}
 if(signal.aborted||!current())throw Error('The active account changed. Reopen this window.');
 if(!result.ok){const messages:Record<string,string>={'private-cloud-not-configured':'Private cloud is not configured. Device saving and file downloads remain available.','fresh-sign-in-required':'Sign in freshly to use private cloud.','not-found':'Project not found in this account.','conflict':'This project changed elsewhere. Reload it before changing or deleting it.','quota':'This account reached its cloud project limit.','project-too-large':'This native project exceeds the 2 MiB cloud limit. Download it instead.','wait-and-retry':'Too many requests. Retry later; no exact retry time was supplied.'};throw Error(messages[value?.error]??'Private cloud is unavailable. Your device copy is unchanged.')}
 if(value?.status!=='ok')throw Error('Private cloud returned an unexpected response.');
 if(body.action==='list'&&(!Array.isArray(value.projects)||value.projects.some((p:CloudProject)=>!p||typeof p.id!=='string'||typeof p.title!=='string'||!Number.isSafeInteger(p.revision))))throw Error('The private project list is invalid.');
 if(['read','create','update'].includes(String(body.action))&&(!value.project||value.project.payload?.format!=='adigun-native-preview'||value.project.payload?.version!==1||!isFileDoc(value.project.payload.document)))throw Error('The saved project is not a supported native document.');
 return value;
}
