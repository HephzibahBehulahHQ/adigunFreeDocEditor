import {unzipSync,strFromU8} from 'fflate';
import {makeDoc} from './model.ts';
import {exportSlidesPptx} from './slides-pptx.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {styleSlideShape} from './slides-shape-style.ts';
import type {SlideShape} from './slides-shapes.ts';
const shape=(id:string,type:SlideShape['type']='rectangle'):SlideShape=>({id,type,x:.1,y:.2,width:.3,height:.2,fill:'#123456',stroke:'#abcdef',lineWidth:1.5,layer:'front'});
test('shape style changes preserve geometry/peers, accept explicit no outline and never mutate source',()=>{
 const source=Object.freeze([Object.freeze(shape('a')),Object.freeze(shape('b'))]);const next=styleSlideShape(source,'a',{fill:'#fedcba',stroke:'#005522',lineWidth:0});assert.deepEqual(next[0],{...source[0],fill:'#fedcba',stroke:'#005522',lineWidth:0});assert.deepEqual(next[1],source[1]);next[1].fill='#000000';assert.equal(source[1].fill,'#123456');assert.equal(source[0].lineWidth,1.5);
});
test('line/arrow context and strict outline bounds reject unsupported styles before mutation',()=>{
 const source=[shape('line','line')];for(const patch of [{fill:'#ffffff'},{stroke:'red'},{lineWidth:0},{lineWidth:13},{opacity:.5} as never,{}])assert.throws(()=>styleSlideShape(source,'line',patch));assert.throws(()=>styleSlideShape(source,'missing',{lineWidth:1}));assert.equal(styleSlideShape(source,'line',{stroke:'#ffffff',lineWidth:.25})[0].lineWidth,.25);assert.equal(source[0].stroke,'#abcdef');
});

test('genuine PPTX preserves explicit zero outline width instead of the writer falsy default',async()=>{
 const doc=makeDoc('slides');doc.slides[0].shapes=[{...shape('no-outline'),lineWidth:0}];
 const files=unzipSync(await exportSlidesPptx(doc)),xml=strFromU8(files['ppt/slides/slide1.xml']);
 const object=xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g)!.find(node=>node.includes('Adigun shape no-outline'))!;
 assert.match(object,/<a:ln w="0"/);assert.match(object,/<a:alpha val="0"/);assert.equal(doc.slides[0].shapes[0].lineWidth,0);
});
