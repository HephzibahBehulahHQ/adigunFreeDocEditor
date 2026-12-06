import test from 'node:test';
import assert from 'node:assert/strict';
import {canUseDocsFullscreen,toggleDocsFullscreen} from './docs-fullscreen.ts';
function fixture(){const calls:string[]=[],doc={fullscreenEnabled:true,fullscreenElement:null as unknown,exitFullscreen:async()=>{calls.push('exit');doc.fullscreenElement=null}};const target={isConnected:true,ownerDocument:doc,requestFullscreen:async()=>{calls.push('enter');doc.fullscreenElement=target}};return {target:target as unknown as HTMLElement,doc,calls}}
test('native full screen toggles only its own target',async()=>{const {target,doc,calls}=fixture();assert.equal(canUseDocsFullscreen(target),true);await toggleDocsFullscreen(target);assert.equal(doc.fullscreenElement,target);await toggleDocsFullscreen(target);assert.equal(doc.fullscreenElement,null);assert.deepEqual(calls,['enter','exit'])});
test('unsupported, detached, conflicting and denied full screen report failure without simulated state',async()=>{
 const {target,doc,calls}=fixture();doc.fullscreenEnabled=false;assert.equal(canUseDocsFullscreen(target),false);await assert.rejects(toggleDocsFullscreen(target),/unavailable/);doc.fullscreenEnabled=true;doc.fullscreenElement={};await assert.rejects(toggleDocsFullscreen(target),/Exit the current/);assert.deepEqual(calls,[]);doc.fullscreenElement=null;target.requestFullscreen=async()=>{throw Error('denied')};await assert.rejects(toggleDocsFullscreen(target),/did not allow/);assert.equal(doc.fullscreenElement,null);
 Object.defineProperty(target,'isConnected',{value:false});assert.equal(canUseDocsFullscreen(target),false);await assert.rejects(toggleDocsFullscreen(target),/unavailable/);
});
