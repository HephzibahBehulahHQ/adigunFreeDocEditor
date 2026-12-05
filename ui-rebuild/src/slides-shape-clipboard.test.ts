import test from 'node:test';
import assert from 'node:assert/strict';
import {serializeSlideShapeClipboard,parseSlideShapeClipboard,planSlideShapeCut,planSlideShapePaste,slideShapeClipboardMaxBytes} from './slides-shape-clipboard.ts';
import {isSlideShapes,type SlideShape} from './slides-shapes.ts';
const shape=(id:string,x=.2,y=.3,type:SlideShape['type']='rectangle'):SlideShape=>({id,type,x,y,width:.1,height:.1,fill:'#aabbcc',stroke:'#123456',lineWidth:1.25,layer:'back'});
const frozen=(shapes:SlideShape[])=>Object.freeze(shapes.map(item=>Object.freeze(item)));
test('copy/cut round trips exact selected geometry/style/layer in source order without touching frozen originals',()=>{
 const originals=frozen([shape('one'),shape('two',.4,.4,'arrow'),shape('three')]);const before=JSON.stringify(originals);
 const text=serializeSlideShapeClipboard(originals,['two','one']);const parsed=parseSlideShapeClipboard(text);assert.deepEqual(parsed,originals.slice(0,2));parsed[0].fill='#000000';assert.equal(originals[0].fill,'#aabbcc');
 const cut=planSlideShapeCut(originals,['two']);assert.deepEqual(cut.shapes,[originals[0],originals[2]]);assert.deepEqual(cut.removedIds,['two']);assert.deepEqual(parseSlideShapeClipboard(cut.clipboardText),[originals[1]]);cut.shapes[0].x=.8;assert.equal(JSON.stringify(originals),before);
 for(const ids of [[],['unknown'],['one','one']])assert.throws(()=>serializeSlideShapeClipboard(originals,ids));
});
test('clipboard parser refuses foreign versions, forged attributes, invalid geometry and oversized Unicode payloads',()=>{
 const payload=JSON.parse(serializeSlideShapeClipboard([shape('one')],['one']));
 for(const candidate of [null,[],{}, {...payload,format:'other'},{...payload,version:'1'},{...payload,version:2},{...payload,extra:true},{...payload,shapes:[]},{...payload,shapes:[{...payload.shapes[0],width:0}]},{...payload,shapes:[{...payload.shapes[0],html:'<script>'}]},{...payload,shapes:[payload.shapes[0],payload.shapes[0]]}])assert.throws(()=>parseSlideShapeClipboard(JSON.stringify(candidate)));
 assert.throws(()=>parseSlideShapeClipboard('not JSON'));assert.throws(()=>parseSlideShapeClipboard('界'.repeat(Math.ceil(slideShapeClipboardMaxBytes/3)+1)),/64 KiB/);
});
test('paste regenerates identifiers, preserves group geometry at boundaries and retains independent style/layer/history snapshots',()=>{
 const source=frozen([shape('one',.7,.8),shape('two',.85,.85,'oval')]);const target=frozen([shape('existing')]);const text=serializeSlideShapeClipboard(source,['one','two']);let n=0;
 const result=planSlideShapePaste(target,text,()=>['one','existing','fresh1','fresh2'][n++],.1);
 assert.deepEqual(result.selectedIds,['fresh1','fresh2']);assert.ok(isSlideShapes(result.shapes));assert.equal(result.inserted[1].x+result.inserted[1].width,1);assert.ok(Math.abs((result.inserted[1].x-result.inserted[0].x)-.15)<1e-12);
 for(let i=0;i<source.length;i++)for(const key of ['type','width','height','fill','stroke','lineWidth','layer'] as const)assert.equal(result.inserted[i][key],source[i][key]);
 result.inserted[0].fill='#000000';assert.equal(result.shapes[1].fill,'#aabbcc');result.shapes[0].x=.6;assert.equal(target[0].x,.2);assert.equal(source[0].x,.7);
 const next=planSlideShapePaste([],text,(()=>{let i=0;return()=>`next${i++}`})(),-1);assert.equal(next.inserted[0].x,0);assert.ok(Math.abs(next.inserted[1].x-.15)<1e-12);
});
test('paste refuses capacity exhaustion and ID collisions without modifying target or source',()=>{
 const source=[shape('source')],text=serializeSlideShapeClipboard(source,['source']);const target=frozen(Array.from({length:100},(_,i)=>shape(`id${i}`)));
 assert.throws(()=>planSlideShapePaste(target,text,()=>{throw Error('Must not request IDs above capacity')}),/at most 100/);
 assert.throws(()=>planSlideShapePaste([],text,()=> 'source'),/unique/);assert.throws(()=>planSlideShapePaste([],text,()=>'<bad>'),/invalid/);assert.throws(()=>planSlideShapePaste([],text,()=> 'fresh',NaN),/finite/);
 assert.equal(target.length,100);assert.equal(source[0].id,'source');
});
