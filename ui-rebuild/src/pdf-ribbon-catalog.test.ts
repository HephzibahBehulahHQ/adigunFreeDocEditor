import test from 'node:test';
import assert from 'node:assert/strict';
import {pdfRibbonTabs,flattenPdfRibbonItems,pdfRibbonInventory} from './pdf-ribbon-catalog.ts';
test('PDF owner tab order and dropdown inventories are complete',()=>{
 assert.deepEqual(pdfRibbonTabs.map(tab=>tab.id),['Home','Comment','Edit','Page','Protect','Convert','Tools','Fill & Sign','Premium','Adigun AI']);
 const labels=(tab:string)=>pdfRibbonTabs.find(value=>value.id===tab)!.groups.flatMap(group=>flattenPdfRibbonItems(group.items)).map(item=>item.label);
 for(const label of ['Hand Tool','Select Text','Screenshot','Zoom Out','Zoom Percentage','Zoom In','Actual Size','Fit Width','Fit Page','Single Page','Continuous Scroll','Two-Page View','Rotate Left','Rotate Right','Highlight','Underline','Add Text','Add Comment','PDF to Word','PDF to Excel','PDF to PPT'])assert.ok(labels('Home').includes(label),label);
 for(const label of ['Highlight','Yellow','Green','Pink','Blue','Underline','Strikethrough','Squiggly','Sticky Note','Freehand Draw (Ink)','Eraser','Shapes','Rectangle','Oval','Arrow','Stamp','Approved','Confidential','Draft'])assert.ok(labels('Comment').includes(label),label);
 for(const label of ['Edit Text & Images','Add Text','Add Image','Link','Crop Page','Watermark','Header & Footer','Background'])assert.ok(labels('Edit').includes(label),label);
 for(const label of ['Insert Pages','Delete Pages','Extract Pages','Split PDF','Merge PDF','Rotate Pages','Page Number'])assert.ok(labels('Page').includes(label),label);
 for(const label of ['Encrypt with Password','Signature','Draw Signature','Type Signature','Redact'])assert.ok(labels('Protect').includes(label),label);
 for(const label of ['Add Text','Check Mark','Cross Mark','Date','Initials','Signature','Draw Signature','Type Signature'])assert.ok(labels('Fill & Sign').includes(label),label);
 for(const label of ['PDF to Word','PDF to Excel','PDF to PPT','PDF to Image','Current Page to PNG','Current Page to JPG'])assert.ok(labels('Convert').includes(label),label);
 for(const tab of pdfRibbonTabs){const ids=tab.groups.flatMap(group=>flattenPdfRibbonItems(group.items)).map(item=>item.id);assert.equal(ids.length,new Set(ids).size,'Duplicate command ID in '+tab.id)}
 assert.ok(pdfRibbonInventory().every(tab=>tab.groups>0&&tab.controls>0));
});
test('unimplemented PDF editing, security and AI commands do not falsely advertise functional engines',()=>{
 for(const id of ['Edit','Protect','Fill & Sign','Adigun AI'])for(const item of pdfRibbonTabs.find(tab=>tab.id===id)!.groups.flatMap(group=>flattenPdfRibbonItems(group.items)))if(!item.children)assert.equal(item.disabled,true,item.label);
});
