import test from 'node:test';
import assert from 'node:assert/strict';
import {slidesRibbonTabs,slidesRibbonInventory,type SlidesRibbonItem} from './slides-ribbon-catalog.ts';
const entries:SlidesRibbonItem[]=[];
function collect(items:SlidesRibbonItem[]){for(const item of items){entries.push(item);collect(item.children??[])}}
for(const tab of slidesRibbonTabs)for(const group of tab.groups)collect(group.items);
test('Slides inventory preserves the owner’s ordered tabs and uniquely addressable nested commands',()=>{
 assert.deepEqual(slidesRibbonTabs.map(tab=>tab.id),['Home','Insert','Design','Transitions','Animations','Slide Show','Review','View','Tools','Premium','Adigun AI']);
 assert.equal(new Set(entries.map(item=>item.id)).size,entries.length);
 assert.equal(entries.length,298);
 assert.equal(slidesRibbonInventory().reduce((n,tab)=>n+tab.groups,0),39);
 assert.ok(!entries.some(item=>/WPS/.test(item.label)));
});
test('Home and Insert retain every mandatory screenshot control and source-defined layouts/shapes',()=>{
 for(const [tab,labels] of Object.entries({Home:['Format Painter','Paste','Cut','Copy','From Current Slide','New Slide','AI Generate Page','Layout','Reset','Section','Font Family','Font Size','Grow Font','Shrink Font','Clear Formatting','Bold','Italic','Underline','Strikethrough','Text Shadow','Superscript','Font Color','Text Highlight Color','Bullets','Numbering','Decrease Indent','Increase Indent','Text Direction','Line Spacing','Columns','Align Left','Align Center','Align Right','Justify','Distribute Text','Align Text','Shapes','Pictures','Shape Fill','Text Box','Arrange','Shape Outline','Shape Effects','Find','Select','Translation'],Insert:['New Slide','AI Generate Page','Table','Pictures','Screenshot','Shapes','Icons','Chart','Adigun Art','Smart Graphics','Text Box','WordArt','Resources','Video','Audio','Symbol','Equation','Comment','Header & Footer','Action Settings','Link','Object','Attachments']})){
 const items=slidesRibbonTabs.find(value=>value.id===tab)!.groups.flatMap(group=>group.items);
 for(const label of labels)assert.ok(items.some(item=>item.label===label),`${tab}: ${label}`);
 assert.deepEqual(items.find(item=>item.label==='Shapes')!.children!.map(item=>item.label),['Rectangle','Oval','Line','Arrow','Rounded Rectangle']);
 assert.deepEqual(items.find(item=>item.label==='New Slide')!.children!.map(item=>item.label),['Title Slide','Title and Content','Section Header','Two Content','Comparison','Blank']);
 }
});
test('source-backed hierarchy retains working Arrange IDs and exposes launchers and complete spacing presets',()=>{
 const home=slidesRibbonTabs[0].groups;
 assert.deepEqual(home.filter(group=>group.launcher).map(group=>group.launcher!.id),['slides.home.clipboard.dialog','slides.home.font.dialog','slides.home.paragraph.dialog']);
 const arrange=home.flatMap(group=>group.items).find(item=>item.label==='Arrange')!;
 assert.equal(arrange.children!.find(item=>item.label==='Align')!.children!.find(item=>item.label==='Align Left')!.id,'slides.home.arrange.align-left');
 assert.ok(arrange.children!.find(item=>item.label==='Rotate')!.children!.some(item=>item.label==='Flip Horizontal'));
 assert.ok(arrange.children!.some(item=>item.label==='Select All'));
 assert.deepEqual(home.flatMap(group=>group.items).find(item=>item.label==='Line Spacing')!.children!.map(item=>item.label),['1.0','1.5','2.0','2.5','3.0','Line Spacing Options']);
});
