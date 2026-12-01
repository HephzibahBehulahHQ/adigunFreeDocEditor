import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findSheetMatches,nextSheetMatch,replaceSheetMatches,sheetSearchLimits} from './sheets-search.ts';
import {SheetHistory} from './sheets-history.ts';
import {makeDoc,isFileDoc,calculate} from './model.ts';
import {cellsToCsv,csvToCells} from './sheets-csv.ts';
test('cell search is literal, Unicode-aware, case/whole-cell optional and row-major over bounded raw contents',()=>{
 const cells={A1:'Alpha alpha',B1:'ALPHA',A2:'Alpha\n',B2:'[a.*]+? $^(){}|\\',C2:'𐐀 Ω',D2:'=SUM(A3:A3)',A3:'42',AA1:'Alpha',Z100:'alpha'};
 assert.deepEqual(findSheetMatches(cells,'alpha').map(m=>[m.key,m.count]),[['A1',2],['B1',1],['A2',1],['Z100',1]]);assert.deepEqual(findSheetMatches(cells,'Alpha',{matchCase:true}).map(m=>m.key),['A1','A2']);assert.deepEqual(findSheetMatches(cells,'alpha',{wholeCell:true}).map(m=>m.key),['B1','Z100']);assert.equal(findSheetMatches(cells,'[a.*]+? $^(){}|\\')[0].key,'B2');assert.equal(findSheetMatches(cells,'𐐨')[0].key,'C2');assert.equal(findSheetMatches(cells,'SUM')[0].key,'D2');assert.deepEqual(findSheetMatches(cells,'84'),[]);assert.deepEqual(findSheetMatches(cells,''),[]);
});
test('search navigation wraps both ways and starts relative to the active cell in row-major order',()=>{
 const matches=findSheetMatches({B1:'x',A2:'x',Z100:'x'},'x');assert.equal(nextSheetMatch(matches,'B1',1),'A2');assert.equal(nextSheetMatch(matches,'B1',-1),'Z100');assert.equal(nextSheetMatch(matches,'Z100',1),'B1');assert.equal(nextSheetMatch(matches,'C1',1),'A2');assert.equal(nextSheetMatch(matches,'C1',-1),'B1');assert.equal(nextSheetMatch(matches,'A1',-1),'Z100');assert.equal(nextSheetMatch([],'A1',1),undefined);
});
test('literal replacement, single-cell/all batches, no-ops and native/CSV formulas preserve source and undo semantics',()=>{
 const original={A1:'Alpha alpha',B1:'ALPHA',A2:'=SUM(B2:C2)',B2:'10',C2:'20',Z100:'keep',AA1:'Alpha'},before=JSON.stringify(original),h=new SheetHistory(original);
 const one=replaceSheetMatches(h.cells,'alpha','$&\nΩ',{},'A1');assert.equal(one.count,2);assert.equal(one.cells.A1,'$&\nΩ $&\nΩ');assert.equal(one.cells.B1,'ALPHA');assert.equal(JSON.stringify(original),before);h.replaceCells(one.cells);h.undo();assert.equal(h.cells.A1,'Alpha alpha');assert.equal(h.canRedo,true);const noop=replaceSheetMatches(h.cells,'Alpha','Alpha',{matchCase:true});h.replaceCells(noop.cells);assert.equal(h.canRedo,true);
 const all=replaceSheetMatches(h.cells,'alpha','Changed');h.replaceCells(all.cells);assert.deepEqual(all.changed,['A1','B1']);assert.equal(all.cells.AA1,'Alpha');h.undo();assert.equal(h.cells.B1,'ALPHA');h.redo();assert.equal(h.cells.A1,'Changed Changed');
 const formula=replaceSheetMatches(h.cells,'SUM','MAX',{},'A2');assert.equal(calculate(formula.cells.A2,formula.cells,new Set(['A2'])),'20');const doc={...makeDoc('sheets','Search.adigun.json',true),cells:formula.cells},reopened=JSON.parse(JSON.stringify(doc));assert.equal(isFileDoc(reopened),true);assert.equal(reopened.cells.A2,'=MAX(B2:C2)');delete reopened.cells.AA1;assert.equal(csvToCells(cellsToCsv(reopened.cells)).A2,'=MAX(B2:C2)');
});
test('query, Unicode, source, occurrence and output budgets refuse work before mutating data/history',()=>{
 const source={A1:'a'.repeat(65537)},before=source.A1;assert.throws(()=>findSheetMatches(source,'x'.repeat(sheetSearchLimits.query+1)),/limit/);assert.throws(()=>findSheetMatches(source,'\ud800'),/Unicode/);assert.throws(()=>replaceSheetMatches(source,'a','\ud800'),/Unicode/);assert.throws(()=>replaceSheetMatches(source,'a','x'.repeat(sheetSearchLimits.replacement+1)),/limit/);assert.throws(()=>findSheetMatches({A1:'x'.repeat(sheetSearchLimits.units+1)},'x'),/text limit/);assert.throws(()=>findSheetMatches({A1:'x'.repeat(sheetSearchLimits.occurrences+1)},'x'),/occurrence/);assert.throws(()=>replaceSheetMatches(source,'a','x'.repeat(65)),/No cells changed/);assert.throws(()=>replaceSheetMatches(source,'a','x',{},'AA1'),/A1–Z100/);assert.equal(source.A1,before);
});
