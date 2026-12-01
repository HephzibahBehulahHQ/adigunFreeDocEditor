import {test} from 'node:test';
import assert from 'node:assert/strict';
import {symbolGroups,symbolFromCode,isInsertableSymbol} from './docs-symbols.ts';
test('all catalogue entries and assigned BMP/astral codes produce literal single characters',()=>{
 for(const group of Object.values(symbolGroups))for(const [symbol]of group)assert.equal(isInsertableSymbol(symbol),true);
 assert.equal(symbolFromCode('U+03A9'),'Ω');assert.equal(symbolFromCode('0026'),'&');assert.equal(symbolFromCode('1D6C2'),'𝛂');assert.equal(symbolFromCode(' 00a9 '),'©');
});
test('invalid, unassigned, surrogate, control and noncharacter codes are refused',()=>{
 for(const code of ['','<script>','110000','D800','0000','007F','0080','200B','FFFF','10FFFF','FDD0','0378','U++03A9','1234567'])assert.equal(symbolFromCode(code),null,code);
 for(const value of ['','ab','<img>','\ud800','\n'])assert.equal(isInsertableSymbol(value),false);
});
