import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/index.mjs';
const html='<html><head><script src="./assets/main.js"></script></head><body><div id="adigun-suite-root">AdigunFreeDocEditor</div></body></html>';
test('main website serves the complete fresh entry and resolves assets from rebuild',async()=>{
 for(const path of ['/','/index.html']){let fetched;const response=await worker.fetch(new Request('https://example.com'+path),{ASSETS:{fetch:async r=>{fetched=new URL(r.url).pathname;return new Response(html,{headers:{'Content-Type':'text/html','ETag':'old','Content-Encoding':'gzip'}})}}});assert.equal(fetched,'/rebuild/');assert.equal(response.status,200);assert.equal(response.headers.get('X-Adigun-Workspace'),'rebuild');assert.equal(response.headers.get('Cache-Control'),'no-store');assert.equal(response.headers.has('ETag'),false);assert.equal(response.headers.has('Content-Encoding'),false);assert.equal(await response.text(),html.replace('<head>','<head><base href="/rebuild/">'));}
});
test('previous site, rebuild URL and existing assets remain directly accessible',async()=>{
 for(const path of ['/?classic=1','/rebuild/','/app.js','/sheets.html']){let fetched;const response=await worker.fetch(new Request('https://example.com'+path),{ASSETS:{fetch:async r=>{fetched=new URL(r.url);return new Response('original')}}});assert.equal(fetched.pathname+fetched.search,path);assert.equal(await response.text(),'original');}
});
test('HEAD has no body and invalid/missing fresh entries do not masquerade as success',async()=>{
 const head=await worker.fetch(new Request('https://example.com/',{method:'HEAD'}),{ASSETS:{fetch:async()=>new Response(null)}});assert.equal(head.body,null);assert.equal(head.headers.get('X-Adigun-Workspace'),'rebuild');const missing=await worker.fetch(new Request('https://example.com/'),{ASSETS:{fetch:async()=>new Response('missing',{status:404})}});assert.equal(missing.status,404);const invalid=await worker.fetch(new Request('https://example.com/'),{ASSETS:{fetch:async()=>new Response('old entry')}});assert.equal(invalid.status,503);
});
test('both deployment configurations route main entry through the Worker',async()=>{const {readFile}=await import('node:fs/promises');const config=await readFile(new URL('../wrangler.toml',import.meta.url),'utf8');assert.equal((config.match(/run_worker_first = \["\/", "\/index.html", "\/api\/account", "\/api\/bot", "\/api\/cloud-config"\]/g)||[]).length,2)});
