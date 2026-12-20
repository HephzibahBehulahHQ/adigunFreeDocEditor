import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeDoc,isFileDoc} from './model.ts';
import {privateCloudRequest} from './private-cloud.ts';
test('all four native document kinds retain actual model data across cloud transport',async()=>{
 for(const kind of ['docs','sheets','slides','pdf'] as const){const doc=makeDoc(kind,'Owned '+kind,true),payload={format:'adigun-native-preview',version:1,document:doc};assert.ok(isFileDoc(doc));const returned={status:'ok',project:{id:'saved',title:doc.name,revision:1,updatedAt:'2026-01-01',payload}};let seen;
 const result=await privateCloudRequest({action:'create',project:{...payload,title:doc.name}},new AbortController().signal,()=>true,async(url,init)=>{seen={url,init};return Response.json(returned)});assert.equal(seen!.url,'/api/private-cloud');assert.equal(seen!.init!.credentials,'same-origin');assert.equal(seen!.init!.cache,'no-store');assert.equal(seen!.init!.redirect,'error');assert.deepEqual(result.project?.payload?.document,doc);assert.equal(JSON.stringify(result.project?.payload?.document),JSON.stringify(doc));}
});
test('cloud responses do not leak stale owner work or invent configured success',async()=>{
 let current=true;await assert.rejects(privateCloudRequest({action:'list'},new AbortController().signal,()=>current,async()=>{current=false;return Response.json({status:'ok',projects:[{id:'secret-A',title:'Private A',revision:1}]})}),/active account changed/);
 await assert.rejects(privateCloudRequest({action:'list'},new AbortController().signal,()=>true,async()=>Response.json({error:'private-cloud-not-configured'},{status:503})),/not configured/);
 await assert.rejects(privateCloudRequest({action:'read'},new AbortController().signal,()=>true,async()=>Response.json({status:'ok',project:{payload:{format:'adigun-native-preview',version:1,document:{kind:'docs'}}}})),/not a supported native document/);
});
