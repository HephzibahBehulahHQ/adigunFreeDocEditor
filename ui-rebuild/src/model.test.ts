import {test} from 'node:test';
import assert from 'node:assert/strict';
import{calculate,makeDoc,meta,seedFiles,isFileDoc}from'./model.ts';
test('all five modules produce independently editable native documents',()=>{for(const kind of ['docs','sheets','slides','pdf','ai'] as const){const a=makeDoc(kind),b=makeDoc(kind);assert.equal(a.kind,kind);assert.notEqual(a.id,b.id);a.slides[0].title='Changed';assert.notEqual(a.slides[0].title,b.slides[0].title);assert.ok(a.name.endsWith(meta[kind].ext));}});
test('spreadsheet sums the actual budget rows to 12350, not the incorrect illustrative mockup value',()=>{const f=makeDoc('sheets');assert.equal(calculate(f.cells.E8,f.cells,new Set(['E8'])),'12350');});
test('five aggregate functions handle empty cells and nonnumeric headings',()=>{const cells={A1:'2',A2:'4',A3:'Header',A4:''};for(const[op,value]of[['SUM','6'],['AVERAGE','3'],['COUNT','2'],['MIN','2'],['MAX','4']])assert.equal(calculate(`=${op}(A1:A4)`,cells),value);});
test('formula cycles and invalid references are diagnosed',()=>{assert.equal(calculate('=SUM(A1:A1)',{A1:'=SUM(A1:A1)'},new Set(['A1'])),'#CYCLE!');assert.equal(calculate('=SUM(A1:A101)',{}),'#REF!');});
test('samples retain specified grouping and document kinds',()=>{const f=seedFiles();assert.equal(f.length,9);assert.equal(f.filter(x=>x.modified.startsWith('Yesterday')).length,4);assert.ok(f.some(x=>x.kind==='docs')&&f.some(x=>x.kind==='pdf')&&f.some(x=>x.kind==='sheets'));});

test('native imports reject unknown modules and malformed component state',()=>{const f=makeDoc('docs');assert.equal(isFileDoc(f),true);assert.equal(isFileDoc({...f,kind:'constructor'}),false);assert.equal(isFileDoc({...f,cells:[]}),false);assert.equal(isFileDoc({...f,slides:[{title:{unsafe:'object'}}]}),false);assert.equal(isFileDoc({...f,page:-1}),false);});

test('a blank document contains no example title or instructional body text',()=>{assert.equal(makeDoc('docs',undefined,true).html,'<p></p>');});
test('native saves retain validated DOCX conversion notes as part of the editable project',()=>{
 const doc=makeDoc('docs');doc.importInfo={format:'docx',profile:'docx-subset-v1',sourceName:'Independent.docx',warnings:['Images were omitted.']};const reopened=JSON.parse(JSON.stringify(doc));assert.equal(isFileDoc(reopened),true);assert.deepEqual(reopened.importInfo,doc.importInfo);
});
test('native imports reject malformed or misplaced DOCX compatibility metadata',()=>{
 const doc=makeDoc('docs');for(const info of [null,[],{format:'docx',profile:'unknown',sourceName:'x',warnings:[]},{format:'docx',profile:'docx-subset-v1',sourceName:'x',warnings:[{html:'unsafe'}]}])assert.equal(isFileDoc({...doc,importInfo:info}),false);assert.equal(isFileDoc({...makeDoc('pdf'),importInfo:{format:'docx',profile:'docx-subset-v1',sourceName:'x',warnings:[]}}),false);
});
