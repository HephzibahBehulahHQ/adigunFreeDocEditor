import test from 'node:test';
import assert from 'node:assert/strict';
import {formatSheetDisplay,isSheetFormats,normalizeSheetFormats,patchSheetFormats} from './sheets-format.ts';
import {calculate} from './sheet-formulas.ts';
test('canonical metadata validates RGB, font fields and deterministic row-major ordering',()=>{
 const normalized=normalizeSheetFormats({Z100:{bold:true},B2:{color:'#aabbcc',fill:'#ffffff',fontFamily:'Arial',fontSize:12.5,align:'right',numberFormat:'Number',decimals:3},A1:{bold:false,fontFamily:'Calibri',fontSize:11,color:'#000000',numberFormat:'General'}});
 assert.deepEqual(Object.keys(normalized),['A1','B2','Z100']);assert.deepEqual(normalized.A1,{bold:false,fontFamily:'Calibri',fontSize:11,color:'#000000',numberFormat:'General'});assert.equal(normalized.B2.color,'#AABBCC');assert.equal(normalized.B2.fill,'#FFFFFF');assert.equal(Object.getPrototypeOf(normalized),null);
 assert.equal(JSON.stringify(normalizeSheetFormats(JSON.parse(JSON.stringify(normalized)))),JSON.stringify(normalized));
});
test('invalid native metadata is refused atomically within bounded grid and style schema',()=>{
 for(const value of [null,[],{A0:{bold:true}},{AA1:{bold:true}},{A101:{bold:true}},{a1:{bold:true}},{A1:null},{A1:[]},{A1:{bold:'yes'}},{A1:{fontSize:201}},{A1:{fontSize:10.1}},{A1:{fontSize:NaN}},{A1:{fontFamily:'Calibri;position:fixed'}},{A1:{fill:'url(https://example.com)'}},{A1:{color:'#abc'}},{A1:{numberFormat:'Date'}},{A1:{decimals:11}},{A1:{align:'justify'}},{A1:{script:'x'}},JSON.parse('{"__proto__":{"bold":true}}')])assert.equal(isSheetFormats(value),false,JSON.stringify(value));
 let reads=0;const accessor={};Object.defineProperty(accessor,'A1',{enumerable:true,get(){reads++;return {bold:true};}});assert.equal(isSheetFormats(accessor),false);assert.equal(reads,0);
 const inherited=Object.create({A1:{bold:true}});assert.equal(isSheetFormats(inherited),false);let coercions=0;assert.equal(isSheetFormats({A1:{numberFormat:{toString(){coercions++;return 'General';}}}}),false);assert.equal(coercions,0);assert.equal(isSheetFormats({A1:{bold:true,[Symbol('x')]:1}}),false);
});
test('range patch is immutable, reversed ranges normalize and null resets only selected fields',()=>{
 const original={A1:{bold:true,color:'#123456'},D4:{italic:true}};const snapshot=JSON.stringify(original);const next=patchSheetFormats(original,{anchor:'B2',focus:'A1'},{italic:true,fill:'#aabbcc'});
 assert.equal(JSON.stringify(original),snapshot);for(const key of ['A1','B1','A2','B2']){assert.equal(next[key].italic,true);assert.equal(next[key].fill,'#AABBCC');}assert.equal(next.A1.bold,true);assert.equal(next.D4.italic,true);
 const reset=patchSheetFormats(next,{anchor:'A1',focus:'A1'},{bold:null,color:null,italic:false,fill:null});assert.deepEqual(reset.A1,{italic:false});assert.equal(next.A1.bold,true);assert.equal(patchSheetFormats(reset,{anchor:'A1',focus:'A1'},{italic:null}).A1,undefined);
 assert.throws(()=>patchSheetFormats(original,{anchor:'Z100',focus:'AA100'},{bold:true}),/A1–Z100/);assert.equal(JSON.stringify(original),snapshot);
});
test('full-grid formatting retains explicit false while null resets and empty patches canonicalize',()=>{
 const all=patchSheetFormats({},{anchor:'A1',focus:'Z100'},{bold:true});assert.equal(Object.keys(all).length,2600);assert.equal(all.Z100.bold,true);
 const disabled=patchSheetFormats(all,{anchor:'A1',focus:'Z100'},{bold:false});assert.equal(Object.keys(disabled).length,2600);assert.deepEqual(disabled.Z100,{bold:false});
 const cleared=patchSheetFormats(disabled,{anchor:'A1',focus:'Z100'},{bold:null});assert.equal(Object.keys(cleared).length,0);
 assert.equal(Object.keys(patchSheetFormats({},{anchor:'A1',focus:'Z100'},{})).length,0);
});
test('number presentation uses calculated values without changing formula or dependent ledger result',()=>{
 const cells={A1:'1000',A2:'=A1*19%',A3:'=A1+A2'};const before=JSON.stringify(cells),result=calculate(cells.A2,cells,new Set(['A2']));
 assert.equal(result,'190');assert.equal(formatSheetDisplay(result,{numberFormat:'Currency'}),'$190.00');assert.equal(formatSheetDisplay(calculate(cells.A3,cells,new Set(['A3'])),{numberFormat:'Number',decimals:3}),'1190.000');assert.equal(JSON.stringify(cells),before);
 assert.equal(formatSheetDisplay('0.195',{numberFormat:'Percentage',decimals:1}),'19.5%');assert.equal(formatSheetDisplay('-1234.5',{numberFormat:'Currency'}),'-$1,234.50');assert.equal(formatSheetDisplay('1.005',{numberFormat:'Number'}),'1.01');assert.equal(formatSheetDisplay('-0',{numberFormat:'Number'}),'0.00');
});
test('General, text, formula errors and nondecimal inputs are never coerced',()=>{
 for(const value of ['00123',' hello ','','#DIV/0!','#CYCLE!','=SUM(A1:A2)','0x10','Infinity','NaN','1,234'])assert.equal(formatSheetDisplay(value),value);
 for(const value of [' hello ','','#DIV/0!','=SUM(A1:A2)','0x10','Infinity','NaN','1,234'])assert.equal(formatSheetDisplay(value,{numberFormat:'Currency'}),value);
 assert.equal(formatSheetDisplay('1e3',{numberFormat:'Number',decimals:0}),'1000');assert.throws(()=>formatSheetDisplay('1',{decimals:-1}),/Invalid/);
});

test('explicit default-valued overrides survive patch, serialization and normalization until reset',()=>{
 const overrides={bold:false,italic:false,underline:false,fontFamily:'Calibri',fontSize:11,color:'#000000',fill:'#ffffff',align:'left',numberFormat:'General',decimals:0};
 const inheritedOverride=patchSheetFormats({A1:{bold:true,italic:true,underline:true,fontFamily:'Arial',fontSize:24,color:'#FF0000',fill:'#008800',align:'right',numberFormat:'Currency',decimals:2}},{anchor:'A1',focus:'A1'},overrides);
 const expected={...overrides,fill:'#FFFFFF'};assert.deepEqual(inheritedOverride.A1,expected);
 const reopened=normalizeSheetFormats(JSON.parse(JSON.stringify(inheritedOverride)));assert.deepEqual(reopened.A1,expected);
 assert.equal(formatSheetDisplay('00123',reopened.A1),'00123');assert.equal(formatSheetDisplay('0.195',reopened.A1),'0.195');
 const noOp=patchSheetFormats(reopened,{anchor:'A1',focus:'Z100'},{});assert.equal(JSON.stringify(noOp),JSON.stringify(reopened));assert.deepEqual(Object.keys(noOp),['A1']);
 const resets=Object.fromEntries(Object.keys(overrides).map(key=>[key,null]));assert.equal(patchSheetFormats(reopened,{anchor:'A1',focus:'A1'},resets).A1,undefined);assert.deepEqual(reopened.A1,expected);
});
