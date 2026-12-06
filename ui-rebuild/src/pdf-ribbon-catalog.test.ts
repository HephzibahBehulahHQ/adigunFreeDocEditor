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

test('current official PDF shape and hyperlink choices remain ordered and inspectable',()=>{
 const find=(tab:string,id:string)=>pdfRibbonTabs.find(value=>value.id===tab)!.groups.flatMap(group=>flattenPdfRibbonItems(group.items)).find(item=>item.id===id)!;
 const shapes=find('Comment','pdf-shapes');
 assert.equal(shapes.disabled,false);
 assert.deepEqual(shapes.children!.map(item=>item.label),['Line','Arrow','Rectangle','Oval','Polygon','Cloud','Customize Shape']);
 assert.equal(shapes.children!.find(item=>item.id==='pdf-shape-rectangle')!.id,'pdf-shape-rectangle');
 const link=find('Edit','pdf-link');
 assert.equal(link.disabled,false);
 assert.deepEqual(link.children!.map(item=>item.label),['Add/Edit Link','Remove All Links']);
 for(const leaf of [...shapes.children!,...link.children!])assert.equal(leaf.disabled,true);
});
test('current native Edit Stamp route retains owner Comment stamps and documented custom entry',()=>{
 const controls=(tab:string)=>pdfRibbonTabs.find(value=>value.id===tab)!.groups.flatMap(group=>flattenPdfRibbonItems(group.items));
 assert.ok(controls('Comment').find(item=>item.id==='pdf-stamp'));
 const stamp=controls('Edit').find(item=>item.id==='pdf-edit-stamp')!;
 assert.deepEqual(stamp.children!.map(item=>item.label),['Add Custom Stamp','Witness','Sign Here','Initial Here','Check Mark','Cross Mark','Approved','Not Approved','Void']);
 assert.ok(stamp.children!.every(item=>item.disabled));
});

test('combined PDF permanent inventory retains 124 placements separately from context',()=>{
 const inventory=pdfRibbonInventory();assert.equal(inventory.length,10);assert.equal(inventory.reduce((sum,tab)=>sum+tab.groups,0),24);assert.equal(inventory.reduce((sum,tab)=>sum+tab.controls,0),82);assert.equal(inventory.reduce((sum,tab)=>sum+tab.includingSubmenus,0),124);
});
