import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchDriveConfig,listDriveFiles,downloadDriveFile,saveNewDriveFile,driveScope,driveFileLimit} from './google-drive.ts';
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
test('mock HTTP: config is validated and minimal Drive scope cannot be replaced by remote configuration',async()=>{
 const config=await fetchDriveConfig(undefined,async()=>json({drive:{status:'configured',clientId:'client',apiKey:'key',appId:'123',pickerConfigured:true,scope:'broader'}}));assert.equal(config.scope,driveScope);
 await assert.rejects(fetchDriveConfig(undefined,async()=>new Response('<html>old website</html>',{headers:{'Content-Type':'text/html'}})),/configuration is unavailable/);
});
test('mock HTTP: app-authorized list uses Drive file endpoint and escaped name search',async()=>{
 let requested='';const files=await listDriveFiles('test-token',"O'Reilly\\notes",undefined,async(url,init)=>{requested=String(url);assert.equal(new Headers(init?.headers).get('Authorization'),'Bearer test-token');assert.equal(init?.credentials,'omit');return json({files:[{id:'safe_123',name:'Ledger.xlsx',mimeType:'application/octet-stream'}]})});assert.equal(files[0].id,'safe_123');const query=new URL(requested).searchParams.get('q')!;assert.match(query,/trashed = false/);assert.ok(query.includes("O\\'Reilly\\\\notes"));assert.equal(new URL(requested).hostname,'www.googleapis.com');
});
test('mock HTTP: native Google files export real corresponding Office bytes and names, not renamed JSON',async()=>{
 for(const [mime,extension,expected] of [['application/vnd.google-apps.document','.docx','wordprocessingml.document'],['application/vnd.google-apps.spreadsheet','.xlsx','spreadsheetml.sheet'],['application/vnd.google-apps.presentation','.pptx','presentationml.presentation']]){
  const calls:string[]=[];const bytes=new Uint8Array([80,75,3,4,0]);const file=await downloadDriveFile('native123','test-token',undefined,async url=>{calls.push(String(url));return calls.length===1?json({id:'native123',name:'Example',mimeType:mime}):new Response(bytes)});assert.equal(file.name,'Example'+extension);assert.ok(file.type.includes(expected));assert.deepEqual(new Uint8Array(await file.arrayBuffer()),bytes);assert.match(calls[1],/\/export\?mimeType=/);
 }
});
test('mock HTTP: binary metadata, IDs, empty/large payloads and provider errors refuse honestly',async()=>{
 await assert.rejects(downloadDriveFile('../bad','token',undefined,async()=>json({})),/identifier/);let calls=0;await assert.rejects(downloadDriveFile('large','token',undefined,async()=>{calls++;return json({id:'large',name:'Big.pdf',mimeType:'application/pdf',size:String(driveFileLimit+1)})}),/32 MiB/);assert.equal(calls,1);
 let i=0;await assert.rejects(downloadDriveFile('file','token',undefined,async()=>++i===1?json({id:'file',name:'empty.pdf',mimeType:'application/pdf'}):new Response(new Uint8Array())),/empty/);
 await assert.rejects(listDriveFiles('token','',undefined,async()=>json({error:{message:'Access denied'}},403)),/Access denied/);
});
test('mock HTTP: save sends actual binary multipart and creates a new file, never patches an existing one',async()=>{
 const binary=new Uint8Array([37,80,68,70,45,49,46,55]);let method='',target='',body:Blob|undefined;
 const result=await saveNewDriveFile({name:'Report.pdf',mimeType:'application/pdf',bytes:binary},'test-token',undefined,async(url,init)=>{target=String(url);method=init?.method??'';body=init?.body as Blob;return json({id:'new_file',name:'Report.pdf',mimeType:'application/pdf'})});assert.equal(result.id,'new_file');assert.equal(method,'POST');assert.equal(new URL(target).pathname,'/upload/drive/v3/files');assert.equal(new URL(target).searchParams.get('uploadType'),'multipart');const bytes=new Uint8Array(await body!.arrayBuffer());assert.ok(new TextDecoder().decode(bytes).includes('"name":"Report.pdf"'));assert.ok(Buffer.from(bytes).includes(Buffer.from(binary)));assert.match(body!.type,/multipart\/related; boundary=/);
 await assert.rejects(saveNewDriveFile({name:'',mimeType:'application/pdf',bytes:binary},'token'),/named supported/);
});

 test('mock HTTP: Office files saved without filename extensions reopen with their real MIME-associated suffix',async()=>{const {downloadDriveFile}=await import('./google-drive.ts');for(const [mimeType,suffix]of [['application/vnd.openxmlformats-officedocument.wordprocessingml.document','.docx'],['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','.xlsx'],['application/vnd.openxmlformats-officedocument.presentationml.presentation','.pptx'],['application/pdf','.pdf'],['application/json','.json']]){const bytes=new Uint8Array([80,75,1,2]),transport:typeof fetch=async url=>String(url).includes('alt=media')?new Response(bytes):Response.json({id:'named_file',name:'My project',mimeType,size:String(bytes.length)});const file=await downloadDriveFile('named_file','test-token',undefined,transport);assert.equal(file.name,'My project'+suffix);assert.deepEqual(new Uint8Array(await file.arrayBuffer()),bytes)}});

test('owner reset rejects all pending authorizations and late callbacks cannot restore another owner token',async()=>{
 const {authorizeDrive,currentDriveToken,forgetDriveToken}=await import('./google-drive.ts');
 const old=Object.getOwnPropertyDescriptor(globalThis,'window');const callbacks:any[]=[],revoked:string[]=[];
 Object.defineProperty(globalThis,'window',{configurable:true,value:{google:{accounts:{oauth2:{initTokenClient:(options:any)=>{callbacks.push(options.callback);return {requestAccessToken(){}}},revoke:(value:string)=>revoked.push(value)}}}}});
 try{
  const config={status:'configured',clientId:'public',apiKey:'',appId:'',pickerConfigured:false,scope:driveScope};
  const first=authorizeDrive(config),second=authorizeDrive(config);const rejected=Promise.all([assert.rejects(first,/cancelled/),assert.rejects(second,/cancelled/)]);
  forgetDriveToken();await rejected;callbacks[0]({access_token:'old-owner',expires_in:3600});callbacks[1]({access_token:'old-owner-2',expires_in:3600});assert.equal(currentDriveToken(),undefined);
  const next=authorizeDrive(config);callbacks[2]({access_token:'new-owner',expires_in:3600});assert.equal(await next,'new-owner');assert.equal(currentDriveToken(),'new-owner');
  callbacks[0]({access_token:'late-again',expires_in:3600});assert.equal(currentDriveToken(),'new-owner');forgetDriveToken();assert.equal(currentDriveToken(),undefined);assert.deepEqual(revoked,['new-owner']);
  const abort=new AbortController(),pending=authorizeDrive(config,abort.signal);const cancelled=assert.rejects(pending,/cancelled/);abort.abort();await cancelled;callbacks[3]({access_token:'aborted',expires_in:3600});assert.equal(currentDriveToken(),undefined);
 }finally{forgetDriveToken();if(old)Object.defineProperty(globalThis,'window',old);else Reflect.deleteProperty(globalThis,'window')}
});
