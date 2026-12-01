import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extendedSheetFillRange,planRepeatSheetFill,planDirectionalSheetFill,shiftSheetFillFormula,sheetFillLimits} from './sheets-fill.ts';
import {parseSheetRange} from './sheets-selection.ts';
import {SheetHistory} from './sheets-history.ts';
import {makeDoc,isFileDoc,calculate} from './model.ts';
import {cellsToCsv,csvToCells} from './sheets-csv.ts';
const range=(value:string)=>parseSheetRange(value)!;
test('Fill shifts supported relative range formulas without changing literal values or trailing whitespace',()=>{
 for(const op of ['SUM','AVERAGE','COUNT','MIN','MAX'])assert.equal(shiftSheetFillFormula(`=${op}(A1:B2)`,2,3),`=${op}(C4:D5)`);assert.equal(shiftSheetFillFormula('=sum(b2:c3) \n',-1,-1),'=sum(A1:B2) \n');assert.equal(shiftSheetFillFormula('Plain\nΩ 001',10,20),'Plain\nΩ 001');assert.equal(shiftSheetFillFormula(' =SUM(A1:A2)',1,1),' =SUM(A1:A2)');for(const formula of ['=A1+B1','=SUM($A$1:A2)','=SUM(A01:A2)','=SUM(A0:A1)'])assert.throws(()=>shiftSheetFillFormula(formula,1,1));assert.throws(()=>shiftSheetFillFormula('=SUM(Z100:Z100)',1,0),/outside/);assert.throws(()=>shiftSheetFillFormula('=SUM(A1:A2)',-1,0),/outside/);
});
test('directional Fill copies source edges over a rectangle for Down, Right, Up and Left',()=>{
 const cells={A1:'a',B1:'b',A2:'c',B2:'d',Z100:'retain'};
 const expected={down:['a','b','a','b'],up:['c','d','c','d'],right:['a','a','c','c'],left:['b','b','d','d']};for(const direction of ['down','up','right','left'] as const){const p=planDirectionalSheetFill(cells,range('B2:A1'),direction);assert.deepEqual(['A1','B1','A2','B2'].map(k=>p.cells[k]),expected[direction]);assert.equal(p.cells.Z100,'retain')}
 assert.deepEqual(planDirectionalSheetFill(cells,range('A1:B1'),'down').changed,[]);
});
test('drag extension repeats source patterns in both axes/directions and preserves original source cells',()=>{
 const cells={C3:'one',C4:'two',D3:'left',E3:'right',C6:'overwrite'};
 const down=planRepeatSheetFill(cells,range('C3:C4'),extendedSheetFillRange(range('C3:C4'),'C8'));assert.deepEqual([3,4,5,6,7,8].map(row=>down.cells['C'+row]),['one','two','one','two','one','two']);const up=planRepeatSheetFill(cells,range('C3:C4'),range('C1:C4'));assert.equal(up.cells.C1,'one');assert.equal(up.cells.C2,'two');const horizontal=planRepeatSheetFill(cells,range('D3:E3'),range('B3:G3'));assert.deepEqual(['B3','C3','D3','E3','F3','G3'].map(k=>horizontal.cells[k]),['left','right','left','right','left','right']);assert.throws(()=>extendedSheetFillRange(range('C3:C4'),'E6'),/diagonally/);assert.throws(()=>planRepeatSheetFill(cells,range('C3:C4'),range('C3:D5')),/direction/);assert.throws(()=>planRepeatSheetFill(cells,range('C3:C4'),range('C3')),/direction/);
});
test('formula/reference and source/output limits refuse the entire Fill before changing data',()=>{
 const cells={A1:'text',B1:'=SUM(Z100:Z100)',A2:'keep',B2:'keep'},before=JSON.stringify(cells);assert.throws(()=>planDirectionalSheetFill(cells,range('A1:B2'),'down'),/outside/);assert.equal(JSON.stringify(cells),before);const large='x'.repeat(1536*1024),mixed=planDirectionalSheetFill({A1:large,B1:'',B2:large},range('A1:B2'),'down');assert.equal(mixed.cells.A2,large);assert.equal(mixed.cells.B2,'');assert.throws(()=>planDirectionalSheetFill({A1:'x'.repeat(sheetFillLimits.units+1)},range('A1:A2'),'down'),/text limit/);assert.throws(()=>planDirectionalSheetFill({A1:'x'.repeat(sheetFillLimits.units/2+1)},range('A1:A2'),'down'),/output/);assert.throws(()=>planDirectionalSheetFill({A1:'='.repeat(sheetFillLimits.formula+1)},range('A1:A2'),'down'),/oversized/);assert.throws(()=>planDirectionalSheetFill(cells,range('A1:B2'),'invalid' as never),/Unsupported/);
});
test('filled values/formulas use one undo batch, preserve absent/empty cells, recalculate and round-trip native/CSV',()=>{
 const h=new SheetHistory({C1:'=SUM(D1:E1)',D1:'10',E1:'20',D2:'30',E2:'40',D3:'50',E3:'60',F1:''}),p=planRepeatSheetFill(h.cells,range('C1'),range('C1:C3'));h.replaceCells(p.cells);assert.equal(h.cells.C3,'=SUM(D3:E3)');assert.equal(calculate(h.cells.C3,h.cells,new Set(['C3'])),'110');h.undo();assert.equal(Object.hasOwn(h.cells,'C2'),false);assert.equal(Object.hasOwn(h.cells,'C3'),false);assert.equal(h.cells.F1,'');h.redo();const doc={...makeDoc('sheets','Fill.adigun.json',true),cells:h.cells},reopened=JSON.parse(JSON.stringify(doc));assert.equal(isFileDoc(reopened),true);assert.equal(reopened.cells.C2,'=SUM(D2:E2)');assert.equal(csvToCells(cellsToCsv(reopened.cells)).C3,'=SUM(D3:E3)');const blank=planDirectionalSheetFill({A2:'clear'},range('A1:A2'),'down');assert.equal(blank.cells.A2,'');assert.equal(Object.hasOwn(blank.cells,'A1'),false);
});
