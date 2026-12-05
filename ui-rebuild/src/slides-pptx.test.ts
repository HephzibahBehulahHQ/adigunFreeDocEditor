import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {exportSlidesPptx} from './slides-pptx.ts';
import {makeDoc} from './model.ts';
test('genuine PPTX retains editable Unicode title/content, order and speaker notes without changing native source',async()=>{
 const doc=makeDoc('slides','Quarterly.pptx',true);doc.slides=[{title:'Quarterly — 世界 & <results>',subtitle:'Revenue: 12000\nCosts: 8500\nBalance: 3500',notes:'Explain the balance.',theme:'Corporate Blue'},{title:'Next steps',subtitle:'Assign owners.',notes:'Private speaker notes.',theme:'Dark Tech'}];const before=JSON.stringify(doc),zip=unzipSync(await exportSlidesPptx(doc));assert.equal(JSON.stringify(doc),before);assert.ok(zip['[Content_Types].xml']);assert.match(strFromU8(zip['ppt/presentation.xml']),/cx="12192000" cy="6858000"/);assert.match(strFromU8(zip['ppt/slides/slide1.xml']),/Quarterly — 世界 &amp; &lt;results&gt;/);assert.match(strFromU8(zip['ppt/slides/slide2.xml']),/Next steps/);assert.match(strFromU8(zip['ppt/notesSlides/notesSlide1.xml']),/Explain the balance/);assert.match(strFromU8(zip['ppt/notesSlides/notesSlide2.xml']),/Private speaker notes/);assert.match(strFromU8(zip['ppt/slides/slide2.xml']),/12243E/);
});
test('invalid text, oversized content and non-presentation input fail without mutating source',async()=>{
 for(const field of ['title','subtitle','notes'] as const){const doc=makeDoc('slides');doc.slides[0][field]='bad\u0000text';await assert.rejects(exportSlidesPptx(doc),/unsupported characters/);doc.slides[0][field]='\ud800';await assert.rejects(exportSlidesPptx(doc),/unsupported characters/);doc.slides[0][field]='x'.repeat(32769);await assert.rejects(exportSlidesPptx(doc),/32768/)}
 await assert.rejects(exportSlidesPptx(makeDoc('docs')),/1–200/);const doc=makeDoc('slides');doc.slides=Array(201).fill(doc.slides[0]);await assert.rejects(exportSlidesPptx(doc),/1–200/);doc.slides=Array(40).fill({...doc.slides[0],subtitle:'x'.repeat(32768)});await assert.rejects(exportSlidesPptx(doc),/1 MiB/);
});
