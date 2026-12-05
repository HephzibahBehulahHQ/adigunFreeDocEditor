import test from 'node:test';
import assert from 'node:assert/strict';
import {assertDocsPictureActive,assertDocsPictureDimensions,assertDocsPictureInputSize,detectDocsPictureType,docsPictureFileLimits,inspectDocsPictureInput,loadDocsPictureFile} from './docs-picture-file.ts';
import {sampleMetadataPng,pngChunk} from './tool-metadata.ts';
const bytes=(text:string)=>new TextEncoder().encode(text);

test('picture type detection uses bytes rather than file extension or claimed MIME',()=>{
 assert.equal(detectDocsPictureType(sampleMetadataPng()),'png');
 assert.equal(detectDocsPictureType(new Uint8Array([255,216,255,224])),'jpeg');
 assert.equal(detectDocsPictureType(bytes('GIF87a')),'gif');assert.equal(detectDocsPictureType(bytes('GIF89a')),'gif');
 assert.equal(detectDocsPictureType(bytes('RIFF0000WEBP')),'webp');
 for(const source of ['', '<svg xmlns="http://www.w3.org/2000/svg"/>','%PDF-1.7','RIFF0000WAVE','GIF88a'])assert.throws(()=>detectDocsPictureType(bytes(source)),/genuine PNG/);
 assert.throws(()=>detectDocsPictureType(new Uint8Array([255,216])),/genuine/);
});
test('picture size and dimensions enforce inclusive bounded values',()=>{
 for(const value of [1,docsPictureFileLimits.inputBytes])assert.doesNotThrow(()=>assertDocsPictureInputSize(value));
 for(const value of [0,-1,Infinity,NaN,1.5,docsPictureFileLimits.inputBytes+1])assert.throws(()=>assertDocsPictureInputSize(value),/5 MiB/);
 for(const [width,height] of [[1,1],[4000,4000],[8000,2000]])assert.doesNotThrow(()=>assertDocsPictureDimensions(width,height));
 for(const [width,height] of [[0,1],[1,-1],[NaN,10],[1,Infinity],[2.5,2],[4001,4000],[Number.MAX_SAFE_INTEGER+1,1]])assert.throws(()=>assertDocsPictureDimensions(width,height),/16 million/);
});
test('PNG input inspection verifies actual structure, CRC and pixel bounds before browser decoding',()=>{
 const source=sampleMetadataPng();assert.deepEqual(inspectDocsPictureInput(source),{sourceType:'png',width:320,height:180});
 const bad=new Uint8Array(source);bad[45]^=1;assert.throws(()=>inspectDocsPictureInput(bad),/checksum/);
 assert.throws(()=>inspectDocsPictureInput(source.subarray(0,source.length-1)),/structure|length/);
 assert.throws(()=>inspectDocsPictureInput(source.subarray(0,8)),/signature/);
 const ihdr=new Uint8Array(source.subarray(16,29)),view=new DataView(ihdr.buffer);view.setUint32(0,4001);view.setUint32(4,4000);
 const huge=new Uint8Array(source);huge.set(pngChunk('IHDR',ihdr),8);assert.throws(()=>inspectDocsPictureInput(huge),/16 million/);
 const animation=pngChunk('acTL',new Uint8Array(8)),animated=new Uint8Array(source.length+animation.length);animated.set(source.subarray(0,33));animated.set(animation,33);animated.set(source.subarray(33),33+animation.length);assert.throws(()=>inspectDocsPictureInput(animated),/Animated PNG/);
});
test('GIF logical-screen bounds and empty/truncated inputs are refused before decoding',()=>{
 const gif=bytes('GIF89a\x01\x00\x01\x00');assert.deepEqual(inspectDocsPictureInput(gif),{sourceType:'gif'});
 assert.throws(()=>inspectDocsPictureInput(bytes('GIF89a')),/truncated/);
 assert.throws(()=>inspectDocsPictureInput(bytes('GIF89a\x00\x00\x01\x00')),/positive/);
 assert.throws(()=>inspectDocsPictureInput(new Uint8Array()),/5 MiB/);
 assert.throws(()=>inspectDocsPictureInput(new Uint8Array(docsPictureFileLimits.inputBytes+1)),/5 MiB/);
});
test('abort is explicit before reading and after a read resolves',async()=>{
 const before=new AbortController();before.abort();assert.throws(()=>assertDocsPictureActive(before.signal),{name:'AbortError'});assert.doesNotThrow(()=>assertDocsPictureActive());
 let reads=0;const neverRead={size:10,arrayBuffer:async()=>{reads++;return new ArrayBuffer(10)}} as File;
 await assert.rejects(loadDocsPictureFile(neverRead,before.signal),{name:'AbortError'});assert.equal(reads,0);
 const during=new AbortController(),source=sampleMetadataPng(),file={size:source.length,arrayBuffer:async()=>{during.abort();return source.buffer}} as File;
 await assert.rejects(loadDocsPictureFile(file,during.signal),{name:'AbortError'});
});
test('pre-read and actual post-read byte sizes are enforced without invoking a decoder',async()=>{
 let reads=0;const tooLarge={size:docsPictureFileLimits.inputBytes+1,arrayBuffer:async()=>{reads++;return new ArrayBuffer(1)}} as File;
 await assert.rejects(loadDocsPictureFile(tooLarge),/5 MiB/);assert.equal(reads,0);
 const grew={size:10,arrayBuffer:async()=>new ArrayBuffer(docsPictureFileLimits.inputBytes+1)} as File;
 await assert.rejects(loadDocsPictureFile(grew),/5 MiB/);
 const disguised=new File([bytes('<svg/>')],'Fake.png',{type:'image/png'});await assert.rejects(loadDocsPictureFile(disguised),/genuine PNG/);
 const malformed=sampleMetadataPng();malformed[45]^=1;await assert.rejects(loadDocsPictureFile(new File([malformed],'Bad.png',{type:'image/png'})),/checksum/);
});
test('environments without a browser decoder fail explicitly rather than fabricate an image',{skip:typeof createImageBitmap==='function'},async()=>{
 await assert.rejects(loadDocsPictureFile(new File([sampleMetadataPng()],'Valid.png',{type:'text/plain'})),/does not support local picture decoding/);
});
