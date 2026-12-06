import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {isSlideBackground,slideDesignStyle,slideGradientBackgroundXml} from './slides-design.ts';
import {makeDoc,isFileDoc} from './model.ts';
import {exportSlidesPptx} from './slides-pptx.ts';
const background={type:'linear-gradient' as const,color:'#123456',endColor:'#abcdef',angle:135};
test('two-color gradient rejects invalid/extra attributes and maps CSS angle to editable DrawingML exactly',()=>{
 assert.equal(isSlideBackground(background),true);
 for(const value of [{...background,angle:-1},{...background,angle:360},{...background,angle:1.5},{...background,angle:NaN},{...background,endColor:'url(evil)'},{...background,stops:[]},{type:'linear-gradient',color:'#ffffff'}])assert.equal(isSlideBackground(value),false);
 for(const [css,ooxml] of [[0,16200000],[90,0],[180,5400000],[270,10800000],[135,2700000]])assert.ok(slideGradientBackgroundXml({...background,angle:css}).includes(`ang="${ooxml}"`));
 assert.equal(slideDesignStyle({theme:'Modern Corporate',background}).backgroundImage,'linear-gradient(135deg, #123456, #abcdef)');assert.equal(slideDesignStyle({theme:'Modern Corporate'}).backgroundImage,'none');
});
test('native gradient survives real editable PPTX export with two stops and no background raster replacement',async()=>{
 const doc=makeDoc('slides');doc.slides[0].background={...background};assert.equal(isFileDoc(doc),true);
 const files=unzipSync(await exportSlidesPptx(doc)),xml=strFromU8(files['ppt/slides/slide1.xml']);
 assert.ok(xml.includes('<a:gradFill rotWithShape="1">'));assert.ok(xml.includes('<a:gs pos="0"><a:srgbClr val="123456"/>'));assert.ok(xml.includes('<a:gs pos="100000"><a:srgbClr val="ABCDEF"/>'));assert.ok(xml.includes('<a:lin ang="2700000" scaled="0"/>'));assert.equal(Object.keys(files).some(path=>/^ppt\/media\/.+/.test(path)),false);assert.equal(doc.slides[0].background.angle,135);
});
