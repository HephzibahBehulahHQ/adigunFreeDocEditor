import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {isSlideLayout,planSlideLayout,slideLayoutCommand,slideLayoutGeometry} from './slides-layout.ts';
import {makeDoc,isFileDoc} from './model.ts';
import {SlideHistory} from './slides-history.ts';
import {exportSlidesPptx} from './slides-pptx.ts';
test('supported layouts preserve actual text/rich/notes/vector data; insert creates new empty layout after selection',()=>{
 const doc=makeDoc('slides');const source=structuredClone(doc.slides),before=JSON.stringify(source);for(const layout of ['Title Slide','Title and Content','Section Header','Blank'] as const){const plan=planSlideLayout(source,1,layout);assert.deepEqual(plan.slides[1],{...source[1],layout});assert.equal(plan.slides[0],source[0]);const inserted=planSlideLayout(source,1,layout,true);assert.equal(inserted.index,2);assert.deepEqual(inserted.slides[2],{title:'',subtitle:'',notes:'',theme:source[1].theme,layout});assert.equal(inserted.slides[3],source[2]);}
 assert.equal(JSON.stringify(source),before);for(const invalid of ['Two Content','Comparison','fake',null])assert.equal(isSlideLayout(invalid),false);assert.throws(()=>planSlideLayout(source,0,'Comparison' as never));assert.throws(()=>planSlideLayout(Array.from({length:200},()=>source[0]),0,'Blank',true),/200/);
 for(const prefix of ['home.layout','home.new-slide','insert.new-slide'])assert.deepEqual(slideLayoutCommand('slides.'+prefix+'.section-header'),{layout:'Section Header',insert:!prefix.includes('layout')});assert.equal(slideLayoutCommand('slides.home.layout.two-content'),undefined);assert.equal(slideLayoutCommand('slides.insert.layout.blank'),undefined);
});
test('native layout validation and independent history keep hidden blank content restorable',()=>{
 const doc=makeDoc('slides');doc.slides[0].layout='Blank';assert.equal(isFileDoc(doc),true);doc.slides[0].layout='Comparison' as never;assert.equal(isFileDoc(doc),false);delete doc.slides[0].layout;
 const h=new SlideHistory(doc.slides);const hidden=planSlideLayout(h.slides,0,'Blank');h.replace(hidden.slides,0,'0:layout');h.commit();assert.equal(h.slides[0].title,doc.slides[0].title);assert.equal(h.undo()!.slides[0].layout,undefined);assert.equal(h.redo()!.slides[0].layout,'Blank');
});
test('actual editable PPTX layout boxes/alignment persist while Blank omits fixed text/decorations and retains notes',async()=>{
 const doc=makeDoc('slides');doc.slides=['Title Slide','Title and Content','Section Header','Blank'].map(layout=>({...doc.slides[0],layout:layout as 'Title Slide',notes:'Retained notes'}));const files=unzipSync(await exportSlidesPptx(doc));
 for(let i=0;i<3;i++){const xml=strFromU8(files[`ppt/slides/slide${i+1}.xml`]),g=slideLayoutGeometry(doc.slides[i].layout);assert.ok(xml.includes('Adigun title'));const object=xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g)!.find(node=>node.includes('Adigun title'))!;assert.ok(object.includes(`x="${Math.round(g.title.x*914400)}"`));assert.ok(object.includes(`y="${Math.round(g.title.y*914400)}"`));assert.ok(object.includes(`algn="${g.align==='center'?'ctr':'l'}"`));}
 const blank=strFromU8(files['ppt/slides/slide4.xml']);assert.equal(blank.includes('Adigun title'),false);assert.equal(blank.includes('Adigun content'),false);assert.equal(blank.includes('<p:sp>'),false);assert.ok(strFromU8(files['ppt/notesSlides/notesSlide4.xml']).includes('Retained notes'));
});
