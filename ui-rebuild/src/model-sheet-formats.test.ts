import test from 'node:test';
import assert from 'node:assert/strict';
import {isFileDoc,makeDoc} from './model.ts';

test('native documents without cell formats remain compatible and do not gain metadata during validation',()=>{
 for(const kind of ['docs','sheets','slides','pdf','ai'] as const){
  const doc=makeDoc(kind,undefined,true),snapshot=JSON.stringify(doc);
  assert.equal(Object.hasOwn(doc,'cellFormats'),false);assert.equal(isFileDoc(doc),true);
  assert.equal(JSON.stringify(doc),snapshot);assert.equal(Object.hasOwn(doc,'cellFormats'),false);
 }
});
test('Sheets accepts bounded native formats and preserves explicit false/default overrides through JSON round trip',()=>{
 const doc=makeDoc('sheets',undefined,true);
 doc.cellFormats={A1:{bold:true,fontFamily:'Arial',fontSize:14,color:'#aabbcc',fill:'#ffffff',align:'center',numberFormat:'Currency',decimals:2},Z100:{bold:false,italic:false,underline:false,fontFamily:'Calibri',fontSize:11,color:'#000000',numberFormat:'General'}};
 const before=JSON.stringify(doc);assert.equal(isFileDoc(doc),true);assert.equal(JSON.stringify(doc),before);
 const reopened=JSON.parse(before);assert.equal(isFileDoc(reopened),true);assert.deepEqual(reopened.cellFormats,doc.cellFormats);
 assert.equal(isFileDoc({...doc,cellFormats:{}}),true);
});
test('invalid addresses and styles reject the whole native document without changing metadata or cell contents',()=>{
 const doc=makeDoc('sheets',undefined,true);doc.cells={A1:'=SUM(A2:A3)',A2:'12',A3:'8'};
 const invalid=[null,[],{AA1:{bold:true}},{A0:{bold:true}},{A101:{bold:true}},{a1:{bold:true}},{A1:null},{A1:[]},{A1:{bold:'true'}},{A1:{fontSize:0}},{A1:{fontSize:201}},{A1:{fontSize:11.2}},{A1:{color:'red'}},{A1:{fill:'url(secret)'}},{A1:{align:'justify'}},{A1:{numberFormat:'Unknown'}},{A1:{decimals:11}},{A1:{unknown:true}},{A1:{bold:undefined}}];
 for(const cellFormats of invalid){const candidate={...doc,cellFormats};const before=JSON.stringify(candidate),keys=Object.keys(cellFormats??{});assert.equal(isFileDoc(candidate),false);assert.equal(JSON.stringify(candidate),before);assert.deepEqual(Object.keys(cellFormats??{}),keys);assert.deepEqual(candidate.cells,{A1:'=SUM(A2:A3)',A2:'12',A3:'8'})}
});
test('cell formatting metadata belongs only to Sheets, including empty metadata',()=>{
 for(const kind of ['docs','slides','pdf','ai'] as const)for(const cellFormats of [{},{A1:{bold:true}}]){
  const candidate={...makeDoc(kind,undefined,true),cellFormats},before=JSON.stringify(candidate);
  assert.equal(isFileDoc(candidate),false);assert.equal(JSON.stringify(candidate),before);
 }
});
