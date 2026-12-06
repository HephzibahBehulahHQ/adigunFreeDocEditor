import {fileOpen,fileSave} from 'browser-fs-access';
/** Opens the OS picker, which may expose folders managed by installed sync clients.
 * This does not authenticate to, or confirm synchronization with, any cloud provider. */
export async function openSyncedFolderFile(accept?:string[]):Promise<File|undefined>{
 try{return await fileOpen({extensions:accept??['.pdf','.docx','.xlsx','.pptx','.adigun.json','.csv','.txt','.html'],multiple:false,description:'Office documents and editable projects'})}
 catch(error){if(error instanceof Error&&error.name==='AbortError')return undefined;throw error}
}
export type SyncedFolderSaveResult={status:'written'|'download-requested'|'cancelled'};
export type SyncedFolderPayload={name:string;mimeType:string;bytes:Uint8Array};
/** A native handle is returned only after the actual write/close succeeds. The
 * download fallback cannot prove where the browser saved a file or cloud sync. */
export async function saveSyncedFolderFile({name,mimeType,bytes}:SyncedFolderPayload):Promise<SyncedFolderSaveResult>{
 if(!name.trim()||name.length>255||/[\\/\u0000-\u001f]/.test(name)||!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>64*1024*1024)throw Error('Choose a named document up to 64 MiB to save.');
 const extension=name.match(/\.[A-Za-z0-9]+$/)?.[0];
 try{const handle=await fileSave(new Blob([new Uint8Array(bytes).buffer],{type:mimeType}),{fileName:name,extensions:extension?[extension]:undefined,description:'Document file'});return {status:handle?'written':'download-requested'}}
 catch(error){if(error instanceof Error&&error.name==='AbortError')return {status:'cancelled'};throw error}
}
