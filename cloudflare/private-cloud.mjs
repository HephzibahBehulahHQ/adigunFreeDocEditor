import {validNativeCloudProject} from './native-cloud-format.mjs';
import {verifiedCloudSession} from './account.mjs';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const limit=2*1024*1024;
const response=(status,value)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(request.method!=='POST')return response(405,{error:'method-not-allowed'});
 if(request.headers.get('Origin')!==url.origin)return response(403,{error:'origin-required'});
 if(env.PRIVATE_CLOUD_ENABLED!=='true')return response(503,{error:'private-cloud-not-configured'});
 if(!env.SUPABASE_URL||!env.SUPABASE_PUBLISHABLE_KEY||!env.ACCOUNT_RPC_PROOF||!env.ACCOUNT_SECRET||!env.ACCOUNT_LIMITER)return response(503,{error:'private-cloud-not-configured'});
 const member=await verifiedCloudSession(request,env);
 if(!member)return response(401,{error:'fresh-sign-in-required'});
 if(!(await env.ACCOUNT_LIMITER.limit({key:'cloud:'+member.subject})).success)return response(429,{error:'wait-and-retry'});
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return response(415,{error:'json-required'});
 // Bound streamed bodies even when Content-Length is absent or forged.
 let body;try{const reader=request.body?.getReader();if(!reader)return response(400,{error:'invalid-request'});let size=0;const parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();return response(413,{error:'project-too-large'})}parts.push(value)}const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length}body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return response(400,{error:'invalid-request'})}
 if(!body||typeof body!=='object'||Array.isArray(body)||!['list','read','create','update','delete','profile-read','profile-save'].includes(body.action))return response(400,{error:'invalid-request'});
 const action=body.action,isProfile=action.startsWith('profile-');
 if(['read','update','delete'].includes(action)&&!uuid.test(body.id??''))return response(400,{error:'invalid-project-id'});
 if(['update','delete'].includes(action)&&(!Number.isSafeInteger(body.revision)||body.revision<1))return response(400,{error:'revision-required'});
 let payload={};
 if(action==='create'||action==='update'){
  const p=body.project;
  if(!validNativeCloudProject(p))return response(400,{error:'invalid-native-project'});
  payload={title:p.title.trim(),format:p.format,version:1,document:p.document};
 }
 if(action==='profile-save'){
  const name=typeof body.profile?.displayName==='string'?body.profile.displayName.trim():'';const avatar=body.profile?.avatar??'';
  if(!name||name.length>100||!validAvatar(avatar))return response(400,{error:'invalid-profile'});
  payload={displayName:name,avatar};
 }
 try{
  const prefix=env.PRODUCT_ACCOUNT_PREFIX??'adigunfreedoceditor';if(!['adigunfreedoceditor','adigunfreedoceditor_preview'].includes(prefix))return response(503,{error:'private-cloud-not-configured'});
  const upstream=await fetch(new URL('/rest/v1/rpc/'+prefix+'_private_cloud',env.SUPABASE_URL),{method:'POST',headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json','Content-Profile':'public'},body:JSON.stringify({worker_proof:env.ACCOUNT_RPC_PROOF,subject_id:member.subject,verified_session_id:member.sessionId,operation:action,project_id:['read','update','delete'].includes(action)?body.id:null,expected_revision:body.revision??null,value:payload}),signal:AbortSignal.timeout(10000)});
  if(!upstream.ok)return response(503,{error:'private-cloud-unavailable'});
  const result=await upstream.json();if(!result||!['ok','not-found','conflict','unauthorized','quota'].includes(result.status))return response(503,{error:'private-cloud-unavailable'});
  if(result.status!=='ok')return response({unauthorized:401,'not-found':404,conflict:409,quota:409}[result.status],{error:result.status});
  // Never reflect caller-provided owner/product fields or upstream diagnostic details.
  return response(200,{status:'ok',...(isProfile?{profile:result.profile}:action==='list'?{projects:result.projects}:result.project?{project:result.project}:{})});
 }catch{return response(503,{error:'private-cloud-unavailable'})}
}};

function validAvatar(value){
 if(value==='')return true;
 if(typeof value!=='string'||value.length>140000)return false;
 const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);if(!match)return false;
 try{const raw=atob(match[2]);if(raw.length>100000||btoa(raw)!==match[2])return false;
 return match[1]==='png'?raw.startsWith('\x89PNG\r\n\x1a\n'):match[1]==='jpeg'?raw.startsWith('\xff\xd8\xff'):raw.startsWith('RIFF')&&raw.slice(8,12)==='WEBP';}catch{return false}
}
