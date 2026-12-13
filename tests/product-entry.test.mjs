import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/index.mjs';
const html='<html><head><script src="./assets/main.js"></script></head><body><div id="adigun-suite-root">AdigunFreeDocEditor</div></body></html>';
test('main website serves the complete fresh entry and resolves assets from rebuild',async()=>{
 for(const path of ['/','/index.html','/?classic=1','/index.html?classic=1']){let fetched;const response=await worker.fetch(new Request('https://example.com'+path),{ASSETS:{fetch:async r=>{fetched=new URL(r.url).pathname;return new Response(html,{headers:{'Content-Type':'text/html','ETag':'old','Content-Encoding':'gzip'}})}}});assert.equal(fetched,'/rebuild/');assert.equal(response.status,200);assert.equal(response.headers.get('X-Adigun-Workspace'),'rebuild');assert.equal(response.headers.get('Cache-Control'),'no-store');assert.equal(response.headers.has('ETag'),false);assert.equal(response.headers.has('Content-Encoding'),false);assert.equal(await response.text(),html.replace('<head>','<head><base href="/rebuild/">'));}
});
test('old editing routes redirect to the private rebuild without reading old assets',async()=>{
 for(const [path,module] of Object.entries({'/docs.html':'docs','/sheets.html':'sheets','/slides.html':'slides','/pdf.html':'pdf','/ai.html':'slides','/tools.html':'tools'})){
 const response=await worker.fetch(new Request('https://example.com'+path+'?classic=1'),{ASSETS:{fetch:async()=>{throw Error('Legacy asset accessed')}}});assert.equal(response.status,302);assert.equal(response.headers.get('Location'),'https://example.com/?module='+module);
 }
});
test('rebuild and unrelated existing assets remain accessible',async()=>{
 for(const path of ['/rebuild/','/product-account-ui.mjs']){let fetched;const response=await worker.fetch(new Request('https://example.com'+path),{ASSETS:{fetch:async r=>{fetched=new URL(r.url);return new Response('asset')}}});assert.equal(fetched.pathname,path);assert.equal(await response.text(),'asset');}
});
test('HEAD has no body and invalid/missing fresh entries do not masquerade as success',async()=>{
 const head=await worker.fetch(new Request('https://example.com/',{method:'HEAD'}),{ASSETS:{fetch:async()=>new Response(null)}});assert.equal(head.body,null);assert.equal(head.headers.get('X-Adigun-Workspace'),'rebuild');const missing=await worker.fetch(new Request('https://example.com/'),{ASSETS:{fetch:async()=>new Response('missing',{status:404})}});assert.equal(missing.status,404);const invalid=await worker.fetch(new Request('https://example.com/'),{ASSETS:{fetch:async()=>new Response('old entry')}});assert.equal(invalid.status,503);
});
test('both deployments intercept every retired HTML route before asset serving',async()=>{const {readFile}=await import('node:fs/promises');const config=await readFile(new URL('../wrangler.toml',import.meta.url),'utf8');const entries=[...config.matchAll(/run_worker_first = (\[[^\n]+\])/g)];assert.equal(entries.length,2);for(const entry of entries){const paths=JSON.parse(entry[1]);for(const path of ['/','/index.html','/docs.html','/sheets.html','/slides.html','/pdf.html','/ai.html','/tools.html','/api/account','/api/bot','/api/cloud-config'])assert.ok(paths.includes(path),path)}});
