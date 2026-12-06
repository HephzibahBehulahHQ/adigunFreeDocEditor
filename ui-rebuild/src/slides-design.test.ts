import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {isSlideBackground,slideAppearance,slideThemeNames,slideThemePalettes,slideThemeCommand} from './slides-design.ts';
import {exportSlidesPptx} from './slides-pptx.ts';
import {makeDoc,isFileDoc} from './model.ts';
import {plainSlideRich} from './slides-rich.ts';
import {SlideHistory} from './slides-history.ts';
test('native backgrounds accept only bounded solid RGB metadata and legacy slides retain defaults',()=>{
 for(const value of [null,{},[],{type:'solid',color:'red'},{type:'gradient',color:'#ffffff'},{type:'solid',color:'#ffffff',url:'https://example.test/x'}])assert.equal(isSlideBackground(value),false);
 assert.equal(isSlideBackground({type:'solid',color:'#aB1234'}),true);assert.equal(slideAppearance({theme:'Corporate Blue'}).background,'#FFFFFF');assert.equal(slideAppearance({theme:'unknown legacy name'}).title,'#193658');
 const doc=makeDoc('slides');doc.slides[0].background={type:'solid',color:'#123456'};assert.equal(isFileDoc(doc),true);doc.slides[0].background={type:'solid',color:'bad'};assert.equal(isFileDoc(doc),false);
 for(const theme of slideThemeNames)assert.equal(slideThemeCommand('slides.design.'+theme.toLowerCase().replace(/ /g,'-')),theme);assert.equal(slideThemeCommand('slides.design.no-theme'),undefined);
});
test('theme/solid background changes round trip through immutable history and preserve explicit rich colors',async()=>{
 const doc=makeDoc('slides');doc.slides=slideThemeNames.map(theme=>({title:'Theme',subtitle:'Body',notes:'',theme}));doc.slides[0].background={type:'solid',color:'#c0ffee'};doc.slides[0].titleRich=plainSlideRich('Theme');doc.slides[0].titleRich.content[0].content![0].marks=[{type:'textStyle',attrs:{color:'#ff00ff'}}];
 const history=new SlideHistory(doc.slides);history.commit();history.replace(doc.slides.map((s,i)=>i===0?{...s,background:{type:'solid',color:'#123456'}}:s),0,'0:design');history.commit();assert.equal(history.undo()!.slides[0].background?.color,'#c0ffee');assert.equal(history.redo()!.slides[0].background?.color,'#123456');assert.equal(doc.slides[0].background.color,'#c0ffee');
 const files=unzipSync(await exportSlidesPptx(doc));
 for(const [i,source] of doc.slides.entries()){const xml=strFromU8(files[`ppt/slides/slide${i+1}.xml`]),palette=slideThemePalettes[source.theme as typeof slideThemeNames[number]];assert.ok(xml.includes(`<p:bgPr><a:solidFill><a:srgbClr val="${i===0?'C0FFEE':palette.background.slice(1)}"`));if(i!==0)assert.ok(xml.includes(palette.title.slice(1))); assert.ok(xml.includes(palette.body.slice(1)));assert.ok(xml.includes(palette.accent.slice(1)));}
 assert.ok(strFromU8(files['ppt/slides/slide1.xml']).includes('FF00FF'));
 doc.slides[0].background={type:'solid',color:'url(evil)'};await assert.rejects(exportSlidesPptx(doc),/supported solid or linear-gradient/);
});
