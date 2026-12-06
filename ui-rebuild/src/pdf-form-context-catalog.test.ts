import test from 'node:test';
import assert from 'node:assert/strict';
import {pdfFormContextGroups,pdfFormContextLabel,pdfFormFieldChoices} from './pdf-form-context-catalog.ts';
test('native contextual labels and known menus stay ordered without invented captions or fonts',()=>{
 assert.equal(pdfFormContextLabel,'Form Editing');assert.ok(pdfFormContextGroups.every(group=>group.label===''));
 const roots=pdfFormContextGroups.flatMap(group=>group.items);assert.deepEqual(roots.map(item=>item.label),['Pan','Select','Add Form Field','Font','Font Size','Font Color','Fill','Border Color','Style','Line Width','Exit']);
 assert.deepEqual(pdfFormFieldChoices.map(item=>item.label),['Text Field','Checkbox','Radio Button','Drop-down Menu','List Box','Button']);
 assert.deepEqual(roots.find(item=>item.id==='pdf-form-style')!.children!.map(item=>item.label),['Solid line','Dashed line']);assert.deepEqual(roots.find(item=>item.id==='pdf-form-line-width')!.children!.map(item=>item.label),Array.from({length:12},(_,index)=>(index+1)+'pt'));
 for(const id of ['font','font-size','font-color','fill','border-color'])assert.equal(roots.find(item=>item.id==='pdf-form-'+id)!.children,undefined);
 assert.equal(roots.reduce((count,item)=>count+1+(item.children?.length??0),0),31);
 assert.equal(new Set(roots.flatMap(item=>[item.id,...(item.children??[]).map(child=>child.id)])).size,31);
});
test('field insertion and property processing remain unavailable',()=>{
 for(const group of pdfFormContextGroups)for(const item of group.items)for(const leaf of item.children??[item])if(!['pdf-form-pan','pdf-form-exit'].includes(leaf.id))assert.equal(leaf.disabled,true,leaf.id);
});
