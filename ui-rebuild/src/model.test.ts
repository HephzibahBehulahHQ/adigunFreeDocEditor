import {test} from 'node:test';
import assert from 'node:assert/strict';
import{calculate,makeDoc,meta,isFileDoc}from'./model.ts';
test('all five modules produce independently editable native documents',()=>{for(const kind of ['docs','sheets','slides','pdf','ai'] as const){const a=makeDoc(kind),b=makeDoc(kind);assert.equal(a.kind,kind);assert.notEqual(a.id,b.id);a.slides[0].title='Changed';assert.notEqual(a.slides[0].title,b.slides[0].title);assert.ok(a.name.endsWith(meta[kind].ext));}});
test('spreadsheet sums the actual budget rows to 12350, not the incorrect illustrative mockup value',()=>{const f=makeDoc('sheets');assert.equal(calculate(f.cells.E8,f.cells,new Set(['E8'])),'12350');});
test('five aggregate functions handle empty cells and nonnumeric headings',()=>{const cells={A1:'2',A2:'4',A3:'Header',A4:''};for(const[op,value]of[['SUM','6'],['AVERAGE','3'],['COUNT','2'],['MIN','2'],['MAX','4']])assert.equal(calculate(`=${op}(A1:A4)`,cells),value);});
test('formula cycles and invalid references are diagnosed',()=>{assert.equal(calculate('=SUM(A1:A1)',{A1:'=SUM(A1:A1)'},new Set(['A1'])),'#CYCLE!');assert.equal(calculate('=SUM(A1:A101)',{}),'#REF!');});
test('explicit generic model creation does not require seeded recent filenames',()=>{for(const kind of ['docs','sheets','slides','pdf'] as const){const blank=makeDoc(kind,undefined,true),fixture=makeDoc(kind,'Synthetic fixture'+meta[kind].ext);assert.equal(blank.name,'Untitled'+meta[kind].ext);assert.equal(blank.location,'Local');assert.equal(fixture.name,'Synthetic fixture'+meta[kind].ext);assert.equal(isFileDoc(blank),true);assert.equal(isFileDoc(fixture),true);assert.notEqual(blank.id,fixture.id)}assert.equal(makeDoc('docs',undefined,true).html,'<p></p>');});

test('native imports reject unknown modules and malformed component state',()=>{const f=makeDoc('docs');assert.equal(isFileDoc(f),true);assert.equal(isFileDoc({...f,kind:'constructor'}),false);assert.equal(isFileDoc({...f,cells:[]}),false);assert.equal(isFileDoc({...f,slides:[{title:{unsafe:'object'}}]}),false);assert.equal(isFileDoc({...f,page:-1}),false);});

test('a blank document contains no example title or instructional body text',()=>{assert.equal(makeDoc('docs',undefined,true).html,'<p></p>');});
test('native saves retain validated DOCX conversion notes as part of the editable project',()=>{
 const doc=makeDoc('docs');doc.importInfo={format:'docx',profile:'docx-subset-v1',sourceName:'Independent.docx',warnings:['Images were omitted.']};const reopened=JSON.parse(JSON.stringify(doc));assert.equal(isFileDoc(reopened),true);assert.deepEqual(reopened.importInfo,doc.importInfo);
});
test('native imports reject malformed or misplaced DOCX compatibility metadata',()=>{
 const doc=makeDoc('docs');for(const info of [null,[],{format:'docx',profile:'unknown',sourceName:'x',warnings:[]},{format:'docx',profile:'docx-subset-v1',sourceName:'x',warnings:[{html:'unsafe'}]}])assert.equal(isFileDoc({...doc,importInfo:info}),false);assert.equal(isFileDoc({...makeDoc('pdf'),importInfo:{format:'docx',profile:'docx-subset-v1',sourceName:'x',warnings:[]}}),false);
});

// Keep adversarial regressions bounded even if the implementation regresses.
import {spawnSync} from 'node:child_process';
function boundedCalculation(body:string){const result=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','-e','import assert from "node:assert/strict";import {calculate} from '+JSON.stringify(new URL('./model.ts',import.meta.url).href)+';'+body],{encoding:'utf8',timeout:3000});assert.equal(result.error,undefined,result.error?.message);assert.equal(result.status,0,result.stderr)}
test('range endpoints reject reversed out-of-grid, zero and enormous references without scanning them',()=>boundedCalculation(`for(const range of ['A101:A1','A1000000000000:A1','A1:A0','A0:A1','AA1:A1','A1:AA1'])assert.equal(calculate('=SUM('+range+')',{}),'#REF!');assert.equal(calculate('=SUM(A3:A1)',{A1:'1',A2:'2',A3:'3'}),'6')`));
test('overlapping acyclic dependencies are memoized and cyclic graphs remain diagnosed',()=>boundedCalculation(`const cells={A100:'1',A99:'1'};for(let r=98;r>=1;r--)cells['A'+r]='=SUM(A'+(r+1)+':A'+(r+2)+')';assert.ok(Number.isFinite(Number(calculate(cells.A1,cells,new Set(['A1'])))));assert.equal(calculate('=SUM(A1:A2)',{A1:'=SUM(A2:A2)',A2:'=SUM(A1:A1)'}),'#CYCLE!')`));
test('excessive valid dependency work returns a visible limit error instead of unbounded recursion',()=>boundedCalculation(`const cells={};for(let c=0;c<26;c++)for(let r=1;r<=100;r++)cells[String.fromCharCode(65+c)+r]='1';for(let r=1;r<=100;r++)cells['A'+r]='=SUM(B1:Z100)';assert.equal(calculate('=SUM(A1:A100)',cells),'#LIMIT!')`));
