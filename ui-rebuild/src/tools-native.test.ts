import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeDoc,isFileDoc} from './model.ts';
test('Studio conversion notes survive native serialization and reject incompatible or unbounded imports',()=>{
 const toolInfo={tool:'markdown' as const,format:'html' as const,sourceName:'Source.html',warnings:['Images use alternative text.']};
 const original={...makeDoc('docs'),html:'<h2>Editable content</h2>',toolInfo},reopened=JSON.parse(JSON.stringify(original));
 assert.equal(isFileDoc(reopened),true);assert.deepEqual(reopened.toolInfo,toolInfo);assert.equal(reopened.html,original.html);
 for(const info of [null,[],{...toolInfo,tool:'other'},{...toolInfo,format:'docx'},{...toolInfo,sourceName:'x'.repeat(1025)},{...toolInfo,warnings:Array(129).fill('x')},{...toolInfo,warnings:['x'.repeat(501)]},{...toolInfo,warnings:[{}]}])assert.equal(isFileDoc({...original,toolInfo:info}),false);
 assert.equal(isFileDoc({...makeDoc('sheets'),toolInfo}),false);
});
