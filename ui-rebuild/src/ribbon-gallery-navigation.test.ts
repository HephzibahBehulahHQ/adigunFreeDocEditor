import test from 'node:test';
import assert from 'node:assert/strict';
import {galleryVerticalNeighbor} from './ribbon-gallery-navigation.ts';
const items=Array.from({length:20},(_,i)=>({id:String(i),headingBefore:i===0?'Directional':i===7?'Shapes':i===12?'Indicators':i===15?'Ratings':undefined}));
const enabled=new Set(items.map(item=>item.id));
test('odd gallery categories preserve columns across full-width headings',()=>{
 assert.equal(galleryVerticalNeighbor(items,enabled,'6',2,'down'),'7');
 assert.equal(galleryVerticalNeighbor(items,enabled,'7',2,'up'),'6');
 assert.equal(galleryVerticalNeighbor(items,enabled,'5',2,'down'),'6');
 assert.equal(galleryVerticalNeighbor(items,enabled,'11',2,'down'),'12');
 assert.equal(galleryVerticalNeighbor(items,enabled,'14',2,'down'),'15');
 assert.equal(galleryVerticalNeighbor(items,enabled,'18',2,'down'),'19');
});
test('gallery wrap, disabled cells and invalid metadata cannot trap keyboard navigation',()=>{
 assert.equal(galleryVerticalNeighbor(items,enabled,'19',2,'down'),'0');
 assert.equal(galleryVerticalNeighbor(items,enabled,'1',2,'up'),'19');
 assert.equal(galleryVerticalNeighbor(items,new Set(['0','8','9']),'6',2,'down'),'8');
 assert.equal(galleryVerticalNeighbor(items,new Set(),'6',2,'down'),undefined);
 assert.equal(galleryVerticalNeighbor(items,enabled,'missing',2,'down'),undefined);
 assert.equal(galleryVerticalNeighbor(items,enabled,'0',0,'down'),undefined);
});
