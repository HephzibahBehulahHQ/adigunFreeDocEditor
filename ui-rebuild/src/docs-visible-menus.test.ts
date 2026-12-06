import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {OfficeRibbonItem} from './OfficeRibbon';
import {docsRibbonCatalog} from './docs-ribbon-catalog.ts';
import {docsVisibleRibbonCatalog,docsVisibleRibbonCommand,docsNewMenuIds} from './docs-visible-menus.ts';

test('expanded Docs menus retain every original command and expose unique source-backed additions',()=>{
 const originalIds:string[]=[],expandedIds:string[]=[];
 const visit=(items:readonly OfficeRibbonItem[],ids:string[])=>{for(const item of items){ids.push(item.id);visit(item.children??[],ids)}};
 for(const groups of Object.values(docsRibbonCatalog))for(const group of groups)visit(group.items,originalIds);
 for(const groups of Object.values(docsVisibleRibbonCatalog))for(const group of groups)visit(group.items,expandedIds);
 assert.equal(originalIds.length,276);assert.equal(docsNewMenuIds.size,31);assert.equal(expandedIds.length,307);
 assert.equal(new Set(expandedIds).size,expandedIds.length);
 for(const id of originalIds)assert.ok(expandedIds.includes(id),id);
 for(const id of expandedIds)assert.equal(docsVisibleRibbonCommand(id)?.id,id);
 assert.equal(docsVisibleRibbonCommand('unknown'),undefined);
 assert.deepEqual(docsVisibleRibbonCommand('docs.home.numbering.more-numbering')?.children?.map(item=>item.label),['Custom','Advanced','Multi-level Numbering']);
});
