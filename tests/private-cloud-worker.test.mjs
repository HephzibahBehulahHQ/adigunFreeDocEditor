import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import account from '../cloudflare/account.mjs';
import cloud from '../cloudflare/private-cloud.mjs';
import {validNativeCloudProject} from '../cloudflare/native-cloud-format.mjs';
const origin='https://product.example.test',subjectA='11111111-1111-4111-a111-111111111111',subjectB='22222222-2222-4222-a222-222222222222',sessionId='33333333-3333-4333-a333-333333333333';
const env={PRIVATE_CLOUD_ENABLED:'true',SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-only-key',ACCOUNT_SECRET:'test-only-secret',ACCOUNT_RPC_PROOF:'test-only-proof',ACCOUNT_LIMITER:{limit:async()=>({success:true})}};
const post=(worker,body,cookie='',extra={})=>worker.fetch(new Request(origin+'/api/'+(worker===cloud?'private-cloud':'account'),{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)}),{...env,...extra});
const doc={id:'native',name:'Circuit notes',kind:'docs',location:'Local',modified:'Today',size:'1KB',starred:false,html:'<p>Evidence</p>',cells:{},slides:[{title:'',subtitle:'',notes:'',theme:'Corporate Blue'}],page:1};
const project={title:doc.name,format:'adigun-native-preview',version:1,document:doc};
function jwt(id){return 'header.'+btoa(JSON.stringify({sub:id,session_id:sessionId}))+'.signature'}
async function session(subject){const email=subject===subjectA?'a@example.test':'b@example.test';const begun=await post(account,{step:'begin',mode:'sign-in',email,password:'test-password-only'});const r=await post(account,{step:'verify',code:'123456'},begun.headers.get('set-cookie').split(';')[0]);assert.equal(r.status,200);const header=r.headers.getSetCookie().find(x=>x.startsWith('__Host-adigunfreedoceditor-session='));assert.ok(Buffer.byteLength(header)<4096,'complete sealed session cookie must remain below browser 4096-byte bound');const cookie=header.split(';')[0];return cookie}
test('native cloud bounds actual document envelope, sources, complex/deceptive inputs',()=>{assert.equal(validNativeCloudProject(project),true);for(const patch of [{document:{kind:'docs'}},{version:2},{document:{...doc,page:0}},{document:{...doc,slides:[]}},{document:{...doc,cells:{A1:42}}},{document:{...doc,docxSource:{format:'docx-base64-v1',sourceName:'x.docx',byteLength:22,data:'not base64'}}}])assert.equal(validNativeCloudProject({...project,...patch}),false);let deep={};let at=deep;for(let i=0;i<70;i++)at=at.x={};assert.equal(validNativeCloudProject({...project,deep}),false)});
test('private cloud uses only sealed subject/session, fails closed and never reflects private backend diagnostics',async()=>{
 let currentEmail='',calls=[];const m=mock.method(globalThis,'fetch',async(url,init)=>{const b=JSON.parse(init.body);if(url.pathname.endsWith('/otp')){currentEmail=b.email;return Response.json({})}if(url.pathname.endsWith('/verify')){const sub=currentEmail.startsWith('a@')?subjectA:subjectB;return Response.json({access_token:jwt(sub),refresh_token:'test-refresh',user:{id:sub,email:currentEmail,email_confirmed_at:'2026-01-01'}})}if(url.pathname.endsWith('_private_cloud')){calls.push(b);return Response.json({status:'ok',projects:[],project:{id:'saved',payload:project},profile:{displayName:'A',avatar:''}})}return Response.json(true)});
 try{
 const a=await session(subjectA),b=await session(subjectB);
 assert.equal((await post(cloud,{action:'list'})).status,401);assert.equal((await post(cloud,{action:'list'},a,{PRIVATE_CLOUD_ENABLED:'false'})).status,503);
 assert.equal((await post(cloud,{action:'create',project:{...project,document:{kind:'docs'}}},a)).status,400);
 assert.equal((await post(cloud,{action:'profile-save',profile:{displayName:'x',avatar:'data:image/svg+xml;base64,AAA='}},a)).status,400);
 for(const [cookie,subject]of [[a,subjectA],[b,subjectB]]){const r=await post(cloud,{action:'list',owner:subject===subjectA?subjectB:subjectA,worker_proof:'attacker',subject_id:'attacker'},cookie);assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal(calls.at(-1).subject_id,subject);assert.equal(calls.at(-1).verified_session_id,sessionId);assert.equal(calls.at(-1).worker_proof,env.ACCOUNT_RPC_PROOF)}
 const created=await post(cloud,{action:'create',project},a);assert.equal(created.status,200);assert.deepEqual(calls.at(-1).value,project);
 assert.equal((await post(cloud,{action:'update',id:subjectA,project},a)).status,400);
 assert.equal((await post(cloud,{action:'create',project:{...project,title:'x'.repeat(2100000)}},a)).status,413);
 const tampered=a.slice(0,-1)+(a.endsWith('0')?'1':'0');assert.equal((await post(cloud,{action:'list'},tampered)).status,401);
 }finally{m.mock.restore()}
});
test('provider Retry-After is preserved only when real and bounded; app limits do not invent deadlines',async()=>{
 let retry='17';const m=mock.method(globalThis,'fetch',async(url)=>url.pathname.endsWith('/otp')?Response.json({},{status:429,headers:{'Retry-After':retry}}):Response.json(true));
 try{let r=await post(account,{step:'begin',mode:'sign-in',email:'a@example.test',password:'test-password-only'});assert.equal(r.status,429);assert.equal(r.headers.get('Retry-After'),'17');assert.equal((await r.json()).retryAfterSeconds,17);retry='secret nonsense';r=await post(account,{step:'begin',mode:'register',email:'a@example.test',password:'test-password-only'});assert.equal(r.headers.get('Retry-After'),null);assert.deepEqual(await r.json(),{error:'wait-and-retry'});r=await post(account,{step:'begin',mode:'register',email:'a@example.test',password:'test-password-only'},'',{ACCOUNT_LIMITER:{limit:async()=>({success:false})}});assert.equal(r.headers.get('Retry-After'),null);}finally{m.mock.restore()}
});
