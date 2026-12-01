import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {parseCsv,serializeCsv,csvToCells,cellsToCsv,decodeCsv,csvLimits} from './sheets-csv.ts';
import {makeDoc,isFileDoc} from './model.ts';
test('CSV preserves quoting, whitespace, empty fields/records and newline variants',()=>{
 assert.deepEqual(parseCsv('a,b,\r\n"c,d","e""f",\r\n\r\n'),[['a','b',''],['c,d','e"f',''],['']]);assert.deepEqual(parseCsv('"a\r\nb",c\n"d\ne",f\r'),[['a\r\nb','c'],['d\ne','f']]);assert.deepEqual(parseCsv(''),[['']]);assert.deepEqual(parseCsv(' a , b '),[[' a ',' b ']]);assert.deepEqual(parseCsv('\r\n\r\n'),[[''],['']]);
});
test('CSV writer/parser round trips explicit row widths, Unicode, formula strings and leading BOM text',()=>{
 const rows=[['Ω','café €','00123','=SUM(A1:A2)'],['a,b','"quoted"','line\nnext',''],['',''],['\ufeffliteral','  spaces ']];assert.deepEqual(parseCsv(serializeCsv(rows)),rows);const cells=csvToCells(serializeCsv(rows));assert.deepEqual(parseCsv(cellsToCsv(cells)),rows);assert.equal(cells.C1,'00123');assert.equal(cells.D1,'=SUM(A1:A2)');
});
test('malformed quoted fields and unsupported text fail explicitly',()=>{
 for(const source of ['"open','a"b','"closed"trailing','"a" ,b','nul\0','\ud800'])assert.throws(()=>parseCsv(source));assert.throws(()=>serializeCsv([['\0']]));assert.throws(()=>cellsToCsv({A1:'\ud800'}));
});
test('CSV limits refuse overflow instead of dropping rows, columns or unsupported cell addresses',()=>{
 assert.equal(parseCsv('x\n'.repeat(100)).length,100);assert.throws(()=>parseCsv('x\n'.repeat(101)),/100-row/);assert.equal(parseCsv(Array(26).fill('x').join(','))[0].length,26);assert.throws(()=>parseCsv(Array(27).fill('x').join(',')),/26-column/);assert.throws(()=>parseCsv('x'.repeat(csvLimits.bytes+1)),/2 MiB/);for(const key of ['AA1','A101','A0','a1','constructor'])assert.throws(()=>cellsToCsv({[key]:'preserve me'}),/A1–Z100/);
});
test('strict UTF-8 decoding accepts BOM/Unicode and refuses damaged or alternate encodings',()=>{
 assert.equal(parseCsv(decodeCsv(new Uint8Array([0xef,0xbb,0xbf,0x61])))[0][0],'a');for(const bytes of [[0xc3,0x28],[0xe2,0x82],[0xc0,0xaf],[0xff,0xfe,0x61,0]])assert.throws(()=>decodeCsv(new Uint8Array(bytes)));
});
test('independent Python CSV imports as editable native cells and exports a reader-checkable artifact',()=>{
 const source=decodeCsv(readFileSync(new URL('../tests/fixtures/independent-sheet.csv',import.meta.url))),cells=csvToCells(source);assert.equal(cells.A2,'Adigun, HQ');assert.equal(cells.B2,'He said "hello"\r\nSecond line');assert.equal(cells.C2,'00123');assert.equal(cells.B3,'café €');cells.B3='Edited café €\nAnother line';const native=JSON.parse(JSON.stringify({...makeDoc('sheets','Independent.csv',true),cells}));assert.equal(isFileDoc(native),true);assert.deepEqual(native.cells,cells);assert.deepEqual(csvToCells(cellsToCsv(native.cells)),cells);mkdirSync(new URL('../work/',import.meta.url),{recursive:true});writeFileSync(new URL('../work/csv-validation.csv',import.meta.url),cellsToCsv(native.cells));
});
