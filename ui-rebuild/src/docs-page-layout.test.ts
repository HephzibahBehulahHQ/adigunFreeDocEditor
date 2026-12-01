import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paperSizes,marginPresets,defaultDocsPageLayout,isDocsPageLayout,pageDimensions,pageLayoutStyle,pageSectionXml,type DocsPageLayout} from './docs-page-layout.ts';
import {isFileDoc,makeDoc} from './model.ts';
test('all specified paper/orientation/margin combinations have valid usable geometry and native persistence',()=>{
 for(const size of Object.keys(paperSizes) as DocsPageLayout['size'][])for(const orientation of ['Portrait','Landscape'] as const)for(const margins of Object.values(marginPresets)){
 const layout={size,orientation,margins};assert.equal(isDocsPageLayout(layout),true);const dimensions=pageDimensions(layout);assert.equal(dimensions.width>dimensions.height,orientation==='Landscape');const native=JSON.parse(JSON.stringify({...makeDoc('docs'),pageLayout:layout}));assert.equal(isFileDoc(native),true);assert.deepEqual(native.pageLayout,layout);assert.equal(pageLayoutStyle(layout).width,dimensions.width+'mm');
 }
});
test('malformed or unusable native page geometry is refused, while older projects remain valid',()=>{
 assert.equal(isFileDoc(makeDoc('docs')),true);
 for(const pageLayout of [null,[],{}, {...defaultDocsPageLayout,size:'constructor'}, {...defaultDocsPageLayout,orientation:'Diagonal'}, {...defaultDocsPageLayout,margins:{top:0,bottom:0,left:100,right:100}}, {...defaultDocsPageLayout,margins:{...defaultDocsPageLayout.margins,top:NaN}}, {...defaultDocsPageLayout,margins:{...defaultDocsPageLayout.margins,left:-1}}, {...defaultDocsPageLayout,margins:{...defaultDocsPageLayout.margins,right:'20'}}])assert.equal(isFileDoc({...makeDoc('docs'),pageLayout}),false);
 assert.equal(isFileDoc({...makeDoc('sheets'),pageLayout:defaultDocsPageLayout}),false);
});
test('Word section geometry preserves legacy defaults and exact Letter landscape narrow dimensions',()=>{
 assert.match(pageSectionXml(),/w:w="11906" w:h="16838"/);assert.match(pageSectionXml(),/w:top="1080" w:right="1170"/);
 const xml=pageSectionXml({size:'Letter',orientation:'Landscape',margins:marginPresets.Narrow});assert.match(xml,/w:w="15840" w:h="12240" w:orient="landscape"/);assert.match(xml,/w:top="720" w:right="720" w:bottom="720" w:left="720"/);assert.throws(()=>pageSectionXml({...defaultDocsPageLayout,size:'Bad'} as unknown as DocsPageLayout),/invalid/);
});
