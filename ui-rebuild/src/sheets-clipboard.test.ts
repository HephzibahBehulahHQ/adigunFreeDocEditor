import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTsv} from './sheets-csv.ts';
import {parseSheetRange} from './sheets-selection.ts';
import {sheetClipboardText,clearedSheetRange,planSheetPaste,writeSheetClipboard,readSheetClipboard} from './sheets-clipboard.ts';
import {SheetHistory} from './sheets-history.ts';
const range=(value:string)=>parseSheetRange(value)!;
test('range clipboard text preserves raw formulas, quotes, tabs, line breaks, Unicode and empty cells',()=>{
 const snapshot={cells:{A1:'a,b',B1:'quote"',A2:'tab\tinside',B2:'line\nΩ',C1:'=SUM(A1:A2)'},range:range('A1:C2')};const text=sheetClipboardText(snapshot);assert.deepEqual(parseTsv(text),[['a,b','quote"','=SUM(A1:A2)'],['tab\tinside','line\nΩ','']]);assert.equal(parseTsv('\ufeffliteral')[0][0],'\ufeffliteral');
});
test('paste plans rectangularise ragged text, preserve other cells and refuse shape/overflow/malformed data atomically',()=>{
 const s={cells:{Z100:'retain',B2:'old'},range:range('B2')},before=JSON.stringify(s.cells);const p=planSheetPaste(s,'a\tb\r\nc\r\n');assert.deepEqual(p.range,range('B2:C3'));assert.equal(p.cells.C3,'');assert.equal(p.cells.Z100,'retain');assert.equal(JSON.stringify(s.cells),before);for(const [target,text]of [['Z100','a\tb'],['A100','a\nb'],['A1:B3','a\tb\nc\td'],['A1','"unclosed'],['A1','']])assert.throws(()=>planSheetPaste({...s,range:range(target)},text));
});
test('clear and paste become single undoable batches, preserving empty/absent key semantics',()=>{
 const h=new SheetHistory({A1:'one',B1:'two',C1:''}),s={cells:h.cells,range:range('A1:C2')};h.replaceCells(clearedSheetRange(s));assert.equal(h.cells.A1,'');assert.equal(Object.hasOwn(h.cells,'A2'),false);h.undo();assert.equal(h.cells.A1,'one');h.replaceCells(planSheetPaste({cells:h.cells,range:range('A2')},'new\tvalue\r\n').cells);h.undo();assert.equal(Object.hasOwn(h.cells,'A2'),false);assert.equal(h.cells.B1,'two');
});
test('cut waits for successful writing and refuses stale contexts or denied permission',async()=>{
 const s={cells:{A1:'retain'},range:range('A1')};let changed=false,finish!:()=>void;const pending=writeSheetClipboard(s,()=>new Promise<void>(resolve=>{finish=resolve}),()=>false,()=>{changed=true});assert.equal(changed,false);finish();await assert.rejects(pending,/cancelled/);assert.equal(changed,false);await assert.rejects(writeSheetClipboard(s,async()=>{throw Error('denied')},()=>true,()=>{changed=true}),/blocked/);assert.equal(changed,false);await writeSheetClipboard(s,async text=>{assert.equal(parseTsv(text)[0][0],'retain')},()=>true,cells=>{changed=true;assert.equal(cells.A1,'')});assert.equal(changed,true);
});
test('asynchronous paste rejects stale/denied/invalid text before applying any cells',async()=>{
 const s={cells:{A1:'retain'},range:range('A1')};let applied=false;const apply=()=>{applied=true};await assert.rejects(readSheetClipboard(s,async()=>'new',()=>false,apply),/cancelled/);await assert.rejects(readSheetClipboard(s,async()=>{throw Error('denied')},()=>true,apply),/blocked/);await assert.rejects(readSheetClipboard(s,async()=>'"bad',()=>true,apply),/closing quote/);assert.equal(applied,false);await readSheetClipboard(s,async()=>'new\tΩ',()=>true,plan=>{assert.equal(plan.cells.B1,'Ω');applied=true});assert.equal(applied,true);
});
