import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {importSlidesPptx} from '../src/slides-pptx-import.ts';
import {isPptxScenes} from '../src/pptx-scene.ts';
const dom=new JSDOM('');globalThis.DOMParser=dom.window.DOMParser;after(()=>dom.window.close());
const input=new Uint8Array(readFileSync(new URL('./fixtures/independent-import.pptx',import.meta.url)));
test('independently authored PowerPoint opens as ordered editable textboxes/images/vectors with native geometry and notes',async()=>{
 const result=await importSlidesPptx(input,'Independent.pptx');assert.equal(result.slides.length,2);assert.deepEqual(result.dimensions,{width:10,height:7.5});assert.equal(isPptxScenes(result.slides.map(s=>s.pptxScene)),true);
 const first=result.slides[0],texts=first.pptxScene.objects.filter(o=>o.kind==='text');assert.equal(first.pptxScene.background,'#E8F0FA');assert.equal(texts[0].text,'Independent deck — 世界');assert.equal(texts[0].x,.1);assert.equal(texts[0].y,.5/7.5);assert.equal(texts[0].fontSize,28);assert.equal(texts[0].color,'#123456');assert.ok(texts[0].rich.content[0].content[0].marks.some(m=>m.type==='bold'));
 const body=texts.find(t=>t.text.includes('Editable body'));assert.equal(Math.round(body.rotation),15);assert.equal(body.rich.content[0].attrs.textAlign,'center');assert.match(body.text,/Second paragraph/);assert.match(first.notes,/Independent speaker notes\nSecond notes line/);
 const image=first.pptxScene.objects.find(o=>o.kind==='image');assert.match(image.src,/^data:image\/png;base64,/);assert.deepEqual(image.crop,{left:.1,top:0,right:.2,bottom:0});assert.equal(image.x,.6);const vector=first.pptxScene.objects.find(o=>o.kind==='shape'&&o.shape==='roundedRectangle');assert.equal(vector.fill,'#4472C4');assert.equal(vector.stroke,'#FF0000');assert.equal(vector.lineWidth,2);assert.ok(first.pptxScene.objects.indexOf(vector)<first.pptxScene.objects.indexOf(image));
 assert.equal(result.slides[1].title,'Second in document order');assert.ok(result.slides[1].pptxScene.objects.find(o=>o.kind==='text'&&o.text.includes('Inherited geometry and theme')).width>0);assert.equal(result.slides[1].notes,'Second slide notes');assert.ok(result.warnings.length);
});
test('slide order follows relationships rather than filenames and supports alternate namespace prefixes',async()=>{
 const parts=unzipSync(input);let main=strFromU8(parts['ppt/presentation.xml']);main=main.replace(/(<p:sldId [^>]+\/>)(<p:sldId [^>]+\/>)/,'$2$1');parts['ppt/presentation.xml']=strToU8(main);parts['ppt/slides/slide1.xml']=strToU8(strFromU8(parts['ppt/slides/slide1.xml']).replace(/\bp:/g,'s:').replace('xmlns:p=','xmlns:s='));const result=await importSlidesPptx(zipSync(parts));assert.equal(result.slides[0].title,'Second in document order');
});
test('corrupt, non-PowerPoint, external-slide, macro, malicious XML and oversized data refuse atomically',async()=>{
 await assert.rejects(importSlidesPptx(new Uint8Array([80,75,1,2])),/Office|ZIP/);await assert.rejects(importSlidesPptx(new Uint8Array(16*1024*1024+1)),/size/);
 for(const mutation of [parts=>parts['[Content_Types].xml']=strToU8(strFromU8(parts['[Content_Types].xml']).replace('presentationml.presentation.main+xml','wordprocessingml.document.main+xml')),parts=>parts['ppt/_rels/presentation.xml.rels']=strToU8(strFromU8(parts['ppt/_rels/presentation.xml.rels']).replace('Target="slides/slide1.xml"','Target="https://example.test/slide.xml" TargetMode="External"')),parts=>parts['ppt/vbaProject.bin']=new Uint8Array([1]),parts=>parts['ppt/slides/slide1.xml']=strToU8('<!DOCTYPE x [<!ENTITY x "boom">]><x/>')]){const parts=unzipSync(input);mutation(parts);await assert.rejects(importSlidesPptx(zipSync(parts)))}
});
test('unsupported structures are explicitly reported without dropping the editable scene or changing source bytes',async()=>{
 const before=new Uint8Array(input),parts=unzipSync(input);parts['ppt/slides/slide1.xml']=strToU8(strFromU8(parts['ppt/slides/slide1.xml']).replace('prst="roundRect"','prst="hexagon"'));const result=await importSlidesPptx(zipSync(parts));assert.ok(result.unsupported.some(item=>item.kind==='Unsupported shape presets'));assert.ok(result.slides[0].pptxScene.objects.some(o=>o.kind==='image'));assert.deepEqual(input,before);
});
