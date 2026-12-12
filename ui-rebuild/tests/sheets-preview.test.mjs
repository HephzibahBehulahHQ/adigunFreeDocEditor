import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {connect} from 'node:net';
import {launchSheetsBrowser} from './sheets-preview.mjs';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function listening(){return new Promise(resolve=>{const socket=connect({host:'127.0.0.1',port:4175});let done=false;const finish=value=>{if(done)return;done=true;socket.destroy();resolve(value)};socket.once('connect',()=>finish(true));socket.once('error',()=>finish(false));socket.setTimeout(500,()=>finish(false));});}
async function closed(){for(let i=0;i<50;i++){if(!await listening())return;await pause(100)}assert.fail('Owned Sheets preview did not clean up port4175.');}
async function forcedColor(run){const previous={FORCE_COLOR:process.env.FORCE_COLOR,SHEETS_URL:process.env.SHEETS_URL,NO_COLOR:process.env.NO_COLOR};process.env.FORCE_COLOR='1';delete process.env.NO_COLOR;delete process.env.SHEETS_URL;try{await run()}finally{for(const[name,value]of Object.entries(previous))if(value===undefined)delete process.env[name];else process.env[name]=value;}}
test('FORCE_COLOR=1 actual Vite startup is recognized and browser close cleans owned port',async()=>{await forcedColor(async()=>{assert.equal(await listening(),false,'port4175 must be free before harness test');const stub=new EventEmitter();stub.close=async()=>stub.emit('disconnected');let launches=0;let opened;try{opened=await launchSheetsBrowser({launch:async()=>{launches++;return stub}},{});assert.equal(opened.address,'http://127.0.0.1:4175/#studio');assert.equal(launches,1);assert.equal(await listening(),true);assert.equal((await fetch(opened.address)).status,200);}finally{await opened?.browser.close();await closed();}});});
test('forced-color startup followed by browser launch failure still cleans owned preview',async()=>{await forcedColor(async()=>{assert.equal(await listening(),false);await assert.rejects(()=>launchSheetsBrowser({launch:async()=>{throw Error('intentional launch failure')}},{}),/intentional launch failure/);await closed();});});
