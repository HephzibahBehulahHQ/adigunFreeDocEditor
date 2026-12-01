import {test} from 'node:test';
import assert from 'node:assert/strict';
import {countWords,wordCountMethod} from './docs-statistics.ts';
test('word rules count Unicode letters/numbers and exclude isolated punctuation or emoji',()=>{
 assert.equal(countWords(''),0);assert.equal(countWords('  \n\t '),0);assert.equal(countWords('Hello, world! 123'),3);assert.equal(countWords('Straße café Ωmega'),3);assert.equal(countWords('😀 — +'),0);assert.equal(countWords("don't stop"),2);assert.ok(wordCountMethod.includes('Unicode'));
});
test('word segmentation handles CJK without requiring literal spaces when available',()=>{
 if(typeof Intl.Segmenter==='function')assert.ok(countWords('你好世界')>1);assert.equal(countWords('e\u0301lan'),1);
});
