/** Real website Drive integration. OAuth access tokens live only in this module's memory. */
export type DriveConfig={status:string;clientId:string;apiKey:string;appId:string;pickerConfigured:boolean;scope:string};
export type DriveFile={id:string;name:string;mimeType:string;size?:string;webViewLink?:string};
export type DriveSavePayload={name:string;mimeType:string;bytes:Uint8Array};
export const driveFileLimit=32*1024*1024;
export const driveScope='https://www.googleapis.com/auth/drive.file';
type Fetcher=typeof fetch;
type GoogleWindow=Window&{google?:any;gapi?:any};
const googleWindow=()=>window as GoogleWindow;
let token:{value:string;expires:number}|undefined;
const scripts=new Map<string,Promise<void>>();
let authorizationGeneration=0;
const pendingAuthorizations=new Set<()=>void>();
function active(signal?:AbortSignal){if(signal?.aborted)throw new DOMException('Google Drive request cancelled.','AbortError')}
export function currentDriveToken(){return token&&token.expires>Date.now()+30_000?token.value:undefined}
export function forgetDriveToken(){authorizationGeneration++;for(const cancel of [...pendingAuthorizations])cancel();const previous=token;token=undefined;if(previous)googleWindow().google?.accounts?.oauth2?.revoke(previous.value,()=>{})}
export async function fetchDriveConfig(signal?:AbortSignal,transport:Fetcher=fetch):Promise<DriveConfig>{
 const response=await transport('/api/cloud-config',{signal,credentials:'omit',cache:'no-store'});
 if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('Google Drive configuration is unavailable on this website.');
 const value=await response.json();const drive=value?.drive;
 if(!drive||!['clientId','apiKey','appId','status','scope'].every(key=>typeof drive[key]==='string')||typeof drive.pickerConfigured!=='boolean')throw Error('Google Drive configuration is invalid.');
 return {...drive,scope:driveScope};
}
function script(src:string){let promise=scripts.get(src);if(!promise){promise=new Promise<void>((resolve,reject)=>{const node=document.createElement('script');node.src=src;node.async=true;node.referrerPolicy='strict-origin-when-cross-origin';const timer=setTimeout(()=>{node.remove();scripts.delete(src);reject(Error('Google sign-in scripts could not load. Check the network and try again.'))},20000);node.onload=()=>{clearTimeout(timer);resolve()};node.onerror=()=>{clearTimeout(timer);node.remove();scripts.delete(src);reject(Error('Google scripts were blocked or unavailable.'))};document.head.appendChild(node)});scripts.set(src,promise)}return promise}
export async function prepareDriveAuthorization(){await script('https://accounts.google.com/gsi/client');if(!googleWindow().google?.accounts?.oauth2)throw Error('Google authorization could not start.')}
/** Invoke from a genuine Connect button, after prepareDriveAuthorization has completed. */
export function authorizeDrive(config:DriveConfig,signal?:AbortSignal):Promise<string>{
 active(signal);if(!config.clientId)return Promise.reject(Error('Google Drive is not configured. The website operator must set its public OAuth client ID.'));
 return new Promise((resolve,reject)=>{
  const oauth=googleWindow().google?.accounts?.oauth2;if(!oauth){reject(Error('Google sign-in has not loaded. Try Connect again.'));return}
  const generation=authorizationGeneration;let done=false;const finish=(error?:Error,value?:string)=>{if(done)return;done=true;pendingAuthorizations.delete(cancel);signal?.removeEventListener('abort',cancel);error?reject(error):resolve(value!)};const cancel=()=>finish(new DOMException('Google authorization cancelled.','AbortError'));pendingAuthorizations.add(cancel);signal?.addEventListener('abort',cancel,{once:true});
  try{const client=oauth.initTokenClient({client_id:config.clientId,scope:driveScope,include_granted_scopes:false,callback:(response:any)=>{if(done||generation!==authorizationGeneration||signal?.aborted){cancel();return}if(response.error||typeof response.access_token!=='string'){finish(Error(response.error_description??response.error??'Google did not authorize Drive access.'));return}token={value:response.access_token,expires:Date.now()+Math.max(0,Number(response.expires_in)||0)*1000};finish(undefined,token.value)},error_callback:(error:any)=>finish(Error(error.type==='popup_closed'?'Google sign-in was cancelled.':'Google sign-in could not open. Allow the sign-in popup and try again.'))});client.requestAccessToken({prompt:'consent'});}catch{finish(Error('Google sign-in could not start.'))}
 });
}
function fileId(id:string){if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,256}$/.test(id))throw Error('Google Drive returned an invalid file identifier.');return id}
async function request(url:string,accessToken:string,init:RequestInit={},transport:Fetcher=fetch){
 if(!accessToken)throw Error('Connect to Google Drive first.');
 const response=await transport(url,{...init,headers:{...Object.fromEntries(new Headers(init.headers).entries()),Authorization:'Bearer '+accessToken},credentials:'omit'});
 if(!response.ok){let detail='';try{const error=await response.json();detail=error?.error?.message??''}catch{}if(response.status===401){token=undefined;throw Error('Google Drive access expired. Connect again.')}throw Error(detail?`Google Drive: ${detail}`:`Google Drive request failed (${response.status}).`)}return response;
}
export async function listDriveFiles(accessToken:string,query='',signal?:AbortSignal,transport:Fetcher=fetch):Promise<DriveFile[]>{
 const term=query.trim().slice(0,200).replace(/\\/g,'\\\\').replace(/'/g,"\\'");const params=new URLSearchParams({q:"trashed = false and mimeType != 'application/vnd.google-apps.folder'"+(term?` and name contains '${term}'`:''),fields:'files(id,name,mimeType,size,webViewLink)',pageSize:'100',orderBy:'modifiedTime desc',spaces:'drive',supportsAllDrives:'true',includeItemsFromAllDrives:'true'});
 const response=await request('https://www.googleapis.com/drive/v3/files?'+params,accessToken,{signal},transport);const data=await response.json();if(!Array.isArray(data.files))throw Error('Google Drive returned an invalid file list.');return data.files.filter((file:any)=>file&&typeof file.name==='string'&&typeof file.mimeType==='string'&&typeof file.id==='string').map((file:any)=>({...file,id:fileId(file.id)}));
}
const nativeExports:Record<string,{mime:string;extension:string}>={
 'application/vnd.google-apps.document':{mime:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',extension:'.docx'},
 'application/vnd.google-apps.spreadsheet':{mime:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',extension:'.xlsx'},
 'application/vnd.google-apps.presentation':{mime:'application/vnd.openxmlformats-officedocument.presentationml.presentation',extension:'.pptx'}
};
async function boundedBytes(response:Response,limit=driveFileLimit){const length=Number(response.headers.get('content-length'));if(Number.isFinite(length)&&length>limit){await response.body?.cancel();throw Error('Drive files are limited to 32 MiB for opening.');}if(!response.body){const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length>limit)throw Error('Drive file exceeds 32 MiB.');return bytes}const reader=response.body.getReader(),chunks:Uint8Array[]=[];let total=0;try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>limit){await reader.cancel();throw Error('Drive file exceeds 32 MiB.')}chunks.push(value)}}finally{reader.releaseLock()}const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}return bytes}
export async function downloadDriveFile(id:string,accessToken:string,signal?:AbortSignal,transport:Fetcher=fetch):Promise<File>{
 const safe=fileId(id);const metadata=await(await request(`https://www.googleapis.com/drive/v3/files/${safe}?fields=id,name,mimeType,size&supportsAllDrives=true`,accessToken,{signal},transport)).json();if(metadata.id!==safe||typeof metadata.name!=='string'||typeof metadata.mimeType!=='string')throw Error('Google Drive file metadata is invalid.');if(metadata.size!==undefined&&(!/^\d+$/.test(metadata.size)||Number(metadata.size)>driveFileLimit))throw Error('Drive files are limited to 32 MiB for opening.');
 const conversion=nativeExports[metadata.mimeType];if(metadata.mimeType.startsWith('application/vnd.google-apps.')&&!conversion)throw Error('This Google file type cannot be opened in an editor.');
 const url=conversion?`https://www.googleapis.com/drive/v3/files/${safe}/export?mimeType=${encodeURIComponent(conversion.mime)}`:`https://www.googleapis.com/drive/v3/files/${safe}?alt=media&supportsAllDrives=true`;
 const response=await request(url,accessToken,{signal},transport),bytes=await boundedBytes(response);active(signal);if(!bytes.length)throw Error('Google Drive returned an empty file.');let name=metadata.name;const binaryExtensions:Record<string,string>={'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'.docx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'.xlsx','application/vnd.openxmlformats-officedocument.presentationml.presentation':'.pptx','application/pdf':'.pdf','application/json':'.json','text/csv':'.csv','text/plain':'.txt','text/html':'.html'};const extension=conversion?.extension??binaryExtensions[metadata.mimeType];if(extension&&!name.toLowerCase().endsWith(extension))name+=extension;return new File([new Uint8Array(bytes).buffer],name,{type:conversion?.mime??metadata.mimeType});
}
export async function saveNewDriveFile(payload:DriveSavePayload,accessToken:string,signal?:AbortSignal,transport:Fetcher=fetch):Promise<DriveFile>{
 if(!payload.name.trim()||payload.name.length>255||!(payload.bytes instanceof Uint8Array)||payload.bytes.length<1||payload.bytes.length>driveFileLimit||!/^[a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+$/.test(payload.mimeType))throw Error('Choose a named supported file up to 32 MiB to save.');
 const boundary='adigun_'+crypto.randomUUID().replace(/-/g,''),body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:payload.name,mimeType:payload.mimeType})}\r\n--${boundary}\r\nContent-Type: ${payload.mimeType}\r\n\r\n`,new Uint8Array(payload.bytes).buffer,`\r\n--${boundary}--`],{type:'multipart/related; boundary='+boundary});
 const response=await request('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink',accessToken,{method:'POST',body,signal},transport),saved=await response.json();if(typeof saved.name!=='string')throw Error('Google Drive did not confirm the saved file.');return {...saved,id:fileId(saved.id)};
}
export async function pickDriveFile(config:DriveConfig,accessToken:string,signal?:AbortSignal):Promise<string|undefined>{
 active(signal);if(!config.apiKey||!config.appId)throw Error('The Google Drive picker requires the website public API key and Google project/app ID. App-authorized files can still be opened from the list.');
 if(document.fullscreenElement)await document.exitFullscreen();active(signal);await script('https://apis.google.com/js/api.js');active(signal);await new Promise<void>((resolve,reject)=>googleWindow().gapi.load('picker',{callback:resolve,onerror:()=>reject(Error('Google Drive picker failed to load.')),timeout:20000,ontimeout:()=>reject(Error('Google Drive picker timed out.'))}));active(signal);
 return new Promise((resolve,reject)=>{const p=googleWindow().google.picker;let picker:any,done=false;const finish=(error?:Error,id?:string)=>{if(done)return;done=true;pendingAuthorizations.delete(cancel);signal?.removeEventListener('abort',cancel);picker?.setVisible(false);error?reject(error):resolve(id)};const cancel=()=>finish(new DOMException('Drive picker cancelled.','AbortError'));pendingAuthorizations.add(cancel);signal?.addEventListener('abort',cancel,{once:true});try{const view=new p.DocsView(p.ViewId.DOCS).setIncludeFolders(false).setSelectFolderEnabled(false);picker=new p.PickerBuilder().setDeveloperKey(config.apiKey).setAppId(config.appId).setOAuthToken(accessToken).setOrigin(location.origin).addView(view).setCallback((data:any)=>{try{if(data.action===p.Action.PICKED)finish(undefined,fileId(data.docs?.[0]?.id));else if(data.action===p.Action.CANCEL)finish()}catch(error){finish(error instanceof Error?error:Error('Google Drive picker returned an invalid file.'))}}).build();picker.setVisible(true);}catch(error){finish(error instanceof Error?error:Error('Google Drive picker could not open.'))}});
}
