import test from 'node:test';
import assert from 'node:assert/strict';
import {SlideHistory} from './slides-history.ts';
import {insertEmptySlide} from './slides-create.ts';
import {makeDoc} from './model.ts';
test('slide insertion and grouped typing undo/redo restore content and selection independently',()=>{
 const source=makeDoc('slides').slides,h=new SlideHistory(source,1),insert=insertEmptySlide(source,1);h.replace(insert.slides,insert.index);h.replace(h.slides.map((s,i)=>i===2?{...s,title:'O'}:s),2,'2:title');h.replace(h.slides.map((s,i)=>i===2?{...s,title:'Own title'}:s),2,'2:title');let result=h.undo()!;assert.equal(result.index,2);assert.equal(result.slides[2].title,'');assert.equal(result.field,'title');result=h.undo()!;assert.equal(result.index,1);assert.deepEqual(result.slides,source);assert.equal(h.canUndo,false);assert.equal(h.redo()!.slides[2].title,'');assert.equal(h.redo()!.slides[2].title,'Own title');assert.equal(h.canRedo,false);
});
test('boundaries, no-op redo preservation, divergent edits and document sessions stay separate',()=>{
 const source=makeDoc('slides').slides,h=new SlideHistory(source),other=new SlideHistory(source);h.replace(source.map((s,i)=>i===0?{...s,title:'First'}:s),0,'0:title');h.commit();h.replace(h.slides.map((s,i)=>i===0?{...s,title:'Second'}:s),0,'0:title');assert.equal(h.undo()!.slides[0].title,'First');assert.equal(h.replace(h.slides,0,'0:title'),undefined);assert.equal(h.canRedo,true);h.replace(h.slides.map((s,i)=>i===0?{...s,title:'Different'}:s),0,'0:title');assert.equal(h.canRedo,false);assert.equal(other.canUndo,false);assert.equal(other.slides[0].title,source[0].title);assert.throws(()=>{h.slides[0].title='Mutated'},TypeError);h.select(1);h.replace(h.slides.map((s,i)=>i===1?{...s,notes:'Notes'}:s),1,'1:notes');assert.equal(h.undo()!.index,1);
});
test('history payload refusal is atomic and entry trimming stays bounded',()=>{
 const source=makeDoc('slides',undefined,true).slides,h=new SlideHistory(source,0,{entries:2,units:400});for(const value of ['one','two','three']){h.commit();h.replace([{...source[0],title:value}])}assert.equal(h.undo()!.slides[0].title,'two');assert.equal(h.undo()!.slides[0].title,'one');assert.equal(h.canUndo,false);const before=JSON.stringify(h.slides);assert.throws(()=>h.replace([{...source[0],title:'x'.repeat(500)}]),/undo payload/);assert.equal(JSON.stringify(h.slides),before);assert.equal(h.canRedo,true);assert.throws(()=>h.select(100),/existing slide/);assert.throws(()=>new SlideHistory(source,0,{entries:0,units:400}),/Invalid/);
});

test('typing that returns to the group start leaves no empty undo step or cross-boundary merge',()=>{const source=makeDoc('slides',undefined,true).slides,h=new SlideHistory(source);const value=(title:string)=>[{...source[0],title}];h.replace(value('A'),0,'0:title');h.replace(value(''),0,'0:title');assert.equal(h.canUndo,false);h.replace(value('A'),0,'0:title');h.commit();h.replace(value('AB'),0,'0:title');h.replace(value('A'),0,'0:title');h.replace(value('ABC'),0,'0:title');assert.equal(h.undo()!.slides[0].title,'A');assert.equal(h.undo()!.slides[0].title,'')});

test('unchanged imported image payload is shared across bounded text history while edits undo exactly',()=>{
 const source={title:'one',subtitle:'',notes:'',theme:'Corporate Blue',pptxScene:{version:1 as const,width:10,height:7.5,background:'#FFFFFF',objects:[{id:'image',kind:'image' as const,x:0,y:0,width:1,height:1,src:'data:image/png;base64,'+'A'.repeat(3*1024*1024)}]}};
 const history=new SlideHistory([source]);const original=history.slides[0].pptxScene;const after=history.replace([{...history.slides[0],title:'two'}],0,'0:title');assert.ok(after);assert.equal(after.slides[0].pptxScene,original);assert.equal(history.undo()!.slides[0].title,'one');assert.equal(history.redo()!.slides[0].title,'two');assert.equal(source.title,'one');
});

test('externally frozen containers do not smuggle mutable child data into history',()=>{
 const source=makeDoc('slides',undefined,true).slides;const child={...source[0],title:'before'};const frozen=Object.freeze([child]);const history=new SlideHistory(frozen);child.title='outside mutation';assert.equal(history.slides[0].title,'before');
});
