import test from 'node:test';
import assert from 'node:assert/strict';
import {insertEmptySlide} from './slides-create.ts';
import {makeDoc,isFileDoc} from './model.ts';
test('blank slides contain empty data rather than instructions or sample content',()=>{
 const doc=makeDoc('slides',undefined,true);assert.equal(doc.slides.length,1);assert.deepEqual(doc.slides[0],{title:'',subtitle:'',notes:'',theme:'Corporate Blue'});assert.equal(isFileDoc(JSON.parse(JSON.stringify(doc))),true);
});
test('insertion is after the selected slide, inherits its theme and preserves independent neighbors',()=>{
 const source=makeDoc('slides').slides;source[1].theme='Dark Tech';const before=JSON.stringify(source);const result=insertEmptySlide(source,1);assert.equal(result.index,2);assert.equal(result.slides.length,source.length+1);assert.deepEqual(result.slides[2],{title:'',subtitle:'',notes:'',theme:'Dark Tech'});assert.equal(JSON.stringify(source),before);assert.equal(result.slides[1],source[1]);assert.equal(result.slides[3],source[2]);result.slides[2].title='Own title';assert.equal(source.some(s=>s.title==='Own title'),false);assert.equal(insertEmptySlide(source,source.length-1).index,source.length);
 for(const selected of [-1,source.length,NaN,1.5])assert.throws(()=>insertEmptySlide(source,selected),/Select an existing/);
});

test('new imported slides inherit physical size and contain editable text boxes',()=>{
 const slide={title:'source',subtitle:'',notes:'',theme:'Corporate Blue',pptxScene:{version:1 as const,width:10,height:7.5,background:'#FFFFFF',objects:[]}};const next=insertEmptySlide([slide],0).slides[1];assert.equal(next.pptxScene?.width,10);assert.equal(next.pptxScene?.height,7.5);assert.equal(next.pptxScene?.objects.filter(object=>object.kind==='text').length,2);assert.ok(next.pptxScene?.objects.every(object=>object.x+object.width<=1));
});
