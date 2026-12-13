import {createHash} from 'node:crypto';
// Test transport only: the production account Worker still issues and verifies every lease/session.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import worker from '../../cloudflare/index.mjs';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
async function serve(buildDirectory){
 const realNow=Date.now,realFetch=globalThis.fetch;let offset=0;const accounts=new Map(),events=[];let holdNextSession=false,releaseHeld=null,holdNoStart=false,releaseNoStart=null,failGuest=false;
 const providerIdentity=email=>{const hash=createHash('sha256').update(String(email).toLowerCase()).digest('hex');return {id:hash.slice(0,8)+'-'+hash.slice(8,12)+'-4'+hash.slice(13,16)+'-a'+hash.slice(17,20)+'-'+hash.slice(20,32),token:'fixture-verified-'+hash}};
 const bindings={SUPABASE_URL:'https://account-fixture.invalid',SUPABASE_PUBLISHABLE_KEY:'fixture-only',ACCOUNT_SECRET:'loopback-fixture-not-valid-in-production',ACCOUNT_RPC_PROOF:'fixture-proof',ACCOUNT_LIMITER:{limit:async()=>({success:true})}};
 Date.now=()=>realNow()+offset;
 globalThis.fetch=async(url,init)=>{
  const u=new URL(url);if(u.origin!==bindings.SUPABASE_URL)return realFetch(url,init);
  const data=JSON.parse(init.body);events.push(u.pathname);
  if(u.pathname==='/auth/v1/otp')return Response.json({});
  if(u.pathname==='/auth/v1/verify')return data.token==='123456'?Response.json({access_token:providerIdentity(data.email).token,refresh_token:providerIdentity(data.email).token+'-refresh',user:{id:providerIdentity(data.email).id,email:data.email,email_confirmed_at:'2026-01-01'}}):Response.json({},{status:403});
  if(data.worker_proof!==bindings.ACCOUNT_RPC_PROOF)return Response.json(false,{status:403});
  if(u.pathname.endsWith('_activate_product_account')){if(init.headers.Authorization!=='Bearer '+providerIdentity(data.email_address).token)return Response.json(false);accounts.set(data.email_address,data.password_proof);return Response.json(true);}
  if(u.pathname.endsWith('_verify_product_session')&&init.headers.Authorization!=='Bearer '+providerIdentity(data.email_address).token)return Response.json(false);
  if(u.pathname.endsWith('_check_product_password')||u.pathname.endsWith('_verify_product_session'))return Response.json(accounts.get(data.email_address)===data.password_proof);
  return Response.json(false,{status:404});
 };
 const root=resolve(buildDirectory),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg','.svg':'image/svg+xml','.txt':'text/plain'};
 const server=http.createServer(async(req,res)=>{try{
  const host=req.headers.host;if(!/^127\.0\.0\.1:\d+$/.test(host)){res.writeHead(403);return res.end();}
  const pathname=new URL(req.url,'http://'+host).pathname;
  if(pathname==='/api/account'){
   const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>16384){res.writeHead(413);return res.end();}chunks.push(c);}
   const headers=new Headers();for(const [key,value]of Object.entries(req.headers))if(value)headers.set(key,Array.isArray(value)?value.join(','):value);
   headers.set('cookie',(headers.get('cookie')||'').replaceAll('qa-adigunfreedoceditor-','__Host-adigunfreedoceditor-'));
   const rawBody=Buffer.concat(chunks).toString(),requestData=JSON.parse(rawBody);events.push({step:requestData.step,allowStart:requestData.allowStart===true});
   if(failGuest&&requestData.step==='guest'&&(failGuest==='any'||requestData.allowStart!==true)){req.socket.destroy();return;}
   const response=await worker.fetch(new Request('http://'+host+'/api/account',{method:req.method,headers,body:rawBody}),bindings);
   if(holdNoStart&&requestData.step==='guest'&&requestData.allowStart!==true){holdNoStart=false;process.send?.({noStartHeld:true});await new Promise(resolve=>releaseNoStart=resolve);releaseNoStart=null;}
   if(holdNextSession&&response.ok){const payload=await response.clone().json();if(payload.step==='signed-in'){holdNextSession=false;process.send?.({held:true});await new Promise(resolve=>releaseHeld=resolve);releaseHeld=null;}}
   res.statusCode=response.status;for(const [key,value]of response.headers)if(key!=='set-cookie')res.setHeader(key,value);
   const cookies=response.headers.getSetCookie();if(cookies.length)res.setHeader('set-cookie',cookies.map(c=>c.replaceAll('__Host-adigunfreedoceditor-','qa-adigunfreedoceditor-').replace(/; Secure/gi,'')));
   return res.end(Buffer.from(await response.arrayBuffer()));
  }
  const assets={fetch:async request=>{try{const path=new URL(request.url).pathname;const file=resolve(root,'.'+decodeURIComponent(path.endsWith('/')?path+'index.html':path));if(!file.startsWith(root+'/'))return new Response('Forbidden',{status:403});return new Response(await readFile(file),{headers:{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}})}catch{return new Response('Not found',{status:404})}}};
  const response=await worker.fetch(new Request('http://'+host+req.url),{...bindings,ASSETS:assets});res.statusCode=response.status;for(const[key,value]of response.headers)res.setHeader(key,value);res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 process.send?.({ready:true,url:'http://127.0.0.1:'+server.address().port});
 process.on('message',async message=>{
  if(message?.type==='advance'&&Number.isFinite(message.ms)&&message.ms>=0){offset+=message.ms;process.send?.({id:message.id,done:true});}
  if(message?.type==='hold-session'){holdNextSession=true;process.send?.({id:message.id,done:true});}
  if(message?.type==='release-session'){releaseHeld?.();process.send?.({id:message.id,done:true});}
  if(message?.type==='hold-no-start'){holdNoStart=true;process.send?.({id:message.id,done:true});}
  if(message?.type==='release-no-start'){releaseNoStart?.();process.send?.({id:message.id,done:true});}
  if(message?.type==='fail-guest'){failGuest=message.mode||'any';process.send?.({id:message.id,done:true});}
  if(message?.type==='clear-guest-failure'){failGuest=false;process.send?.({id:message.id,done:true});}
  if(message?.type==='account-calls'){process.send?.({id:message.id,calls:events.filter(e=>typeof e==='object')});}
  if(message?.type==='close'){server.closeAllConnections();await new Promise(r=>server.close(r));process.exit(0);}
 });
}

export async function nativeAccountServer(buildDirectory){
 // Keep the controlled backend clock and provider fixture OUT of the browser driver's process.
 const child=fork(fileURLToPath(import.meta.url),['--serve',resolve(buildDirectory)],{stdio:['ignore','inherit','inherit','ipc']});
 const ready=await new Promise((resolve,reject)=>{child.once('message',resolve);child.once('error',reject);child.once('exit',code=>reject(Error('Native account fixture exited '+code)));});
 if(!ready.ready)throw Error('Native account fixture did not start');
 let sequence=0,held=false,noStartHeld=false;const waiters=[],noStartWaiters=[];
 child.on('message',message=>{if(message?.held){held=true;for(const resolve of waiters.splice(0))resolve();}if(message?.noStartHeld){noStartHeld=true;for(const resolve of noStartWaiters.splice(0))resolve();}});
 const command=async(type,data={})=>{const id=++sequence;return await new Promise((resolve,reject)=>{const handler=m=>{if(m?.id===id){child.off('message',handler);resolve(m);}};child.on('message',handler);child.send({type,...data,id},e=>{if(e){child.off('message',handler);reject(e);}});});};
 return {url:ready.url,async accountCalls(){return (await command('account-calls')).calls;},async holdNextNoStart(){noStartHeld=false;await command('hold-no-start');},async waitForNoStartHeld(){if(!noStartHeld)await new Promise(resolve=>noStartWaiters.push(resolve));},releaseNoStart:()=>command('release-no-start'),failNextGuest:()=>command('fail-guest'),failNoStartGuest:()=>command('fail-guest',{mode:'no-start'}),clearGuestFailure:()=>command('clear-guest-failure'),advance:ms=>command('advance',{ms}),async holdNextSession(){held=false;await command('hold-session');},async waitForHeld(){if(!held)await new Promise(resolve=>waiters.push(resolve));},releaseSession:()=>command('release-session'),async close(){if(child.exitCode!==null)return;await new Promise(resolve=>{child.once('exit',resolve);child.send({type:'close'});});}};
}
if(process.argv[2]==='--serve')await serve(process.argv[3]);
