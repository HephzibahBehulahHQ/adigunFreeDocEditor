import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate} from './sheet-formulas.ts';
test('ledger arithmetic recalculates referenced quantities, costs, tax and aggregate totals',()=>{
 const cells={C2:'10',D2:'250',E2:'=C2*D2',C3:'25',D3:'120',E3:'=C3*D3',E4:'=SUM(E2:E3)',E5:'=E4*19%',E6:'=ROUND(E4+E5,2)'};
 assert.equal(calculate(cells.E6,cells,new Set(['E6'])),'6545');cells.C2='12';assert.equal(calculate(cells.E6,cells,new Set(['E6'])),'7140');
});
test('precedence, parentheses, unary, exponents, decimal scientific input and nested functions',()=>{
 for(const [f,v] of [['=2+3*4','14'],['=(2+3)*4','20'],['=-2^2','4'],['=2^3^2','512'],['=1e2+.5','100.5'],['=ABS(-5)+ROUND(2.345,2)','7.35'],['=ROUND(1.005,2)','1.01'],['=ROUND(-1.005,2)','-1.01'],['=ROUND(125,-1)','130'],['=SUM(A1:A3,MAX(B1:B2),2*3)','20'],['=A1/2','1']])assert.equal(calculate(f,{A1:'2',A2:'3',A3:'Header',B1:'8',B2:'9'}),v);
 assert.equal(calculate('=A1',{A1:'Heading'}),'Heading');assert.equal(calculate('=A1+1',{}),'1');assert.equal(calculate('=0.1+0.2',{}),'0.3');
});
test('visible arithmetic errors propagate through dependencies without altering source',()=>{
 const cells={A1:'=1/0',A2:'=A1+1'};assert.equal(calculate(cells.A2,cells),'#DIV/0!');assert.equal(cells.A1,'=1/0');
 for(const [f,v] of [['=A1+1','#VALUE!'],['=AA1*2','#REF!'],['=A0','#REF!'],['=Z101','#REF!'],['=SUM(A1:AA1)','#REF!'],['=2^1024','#NUM!'],['=SUM(1,','#FORMULA?'],['=fetch(1)','#FORMULA?'],['=A1:A2','#VALUE!']])assert.equal(calculate(f,{A1:'Heading'}),v);
 assert.equal(calculate('=B1+1',{B1:'=A1*2',A1:'=B1'},new Set(['A1'])),'#CYCLE!');
});
test('formula size, nesting and dependency work stay bounded',()=>{
 assert.equal(calculate('='+ '1+'.repeat(3000)+'1',{}),'#LIMIT!');assert.equal(calculate('='+ '('.repeat(100)+'1'+')'.repeat(100),{}),'#LIMIT!');assert.equal(calculate('='+ '-'.repeat(100)+'1',{}),'#LIMIT!');
 assert.equal(calculate('='+ '2^'.repeat(100)+'2',{}),'#LIMIT!');
});
