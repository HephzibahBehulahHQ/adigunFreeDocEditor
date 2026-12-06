import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import config from '../cloudflare/cloud-config.mjs';
import worker from '../cloudflare/index.mjs';
test('public cloud configuration whitelists browser identifiers and never account/OAuth secrets',async()=>{
 const env={GOOGLE_DRIVE_CLIENT_ID:' public-client.apps.googleusercontent.com ',GOOGLE_DRIVE_API_KEY:'public-restricted-api-key',GOOGLE_DRIVE_APP_ID:'123456789',GOOGLE_CLIENT_SECRET:'never-return-this',ACCOUNT_SECRET:'private-account',ACCESS_TOKEN:'private-token',ASSETS:{fetch(){throw Error('Configuration must route before static assets')}}};
 const response=await worker.fetch(new Request('https://example.test/api/cloud-config'),env);assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'no-store');const text=await response.text();assert.doesNotMatch(text,/never-return-this|private-account|private-token/);const value=JSON.parse(text);assert.deepEqual(Object.keys(value),['drive']);assert.deepEqual(value.drive,{status:'configured',clientId:'public-client.apps.googleusercontent.com',apiKey:'public-restricted-api-key',appId:'123456789',pickerConfigured:true,scope:'https://www.googleapis.com/auth/drive.file'});
});
test('missing config is truthful, HEAD has no body and writes are rejected',async()=>{
 const result=await config.fetch(new Request('https://example.test/api/cloud-config'),{});assert.equal((await result.json()).drive.status,'not-configured');const head=await config.fetch(new Request('https://example.test/api/cloud-config',{method:'HEAD'}),{});assert.equal(await head.text(),'');assert.equal((await config.fetch(new Request('https://example.test/api/cloud-config',{method:'POST'}),{})).status,405);
 const source=readFileSync(new URL('../wrangler.toml',import.meta.url),'utf8');const routes=[...source.matchAll(/run_worker_first\s*=\s*\[([^\]]+)\]/g)];assert.equal(routes.length,2);for(const route of routes)assert.match(route[1],/"\/api\/cloud-config"/);
});
