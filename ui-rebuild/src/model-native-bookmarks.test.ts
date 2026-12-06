import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html>');for(const key of ['window','document'] as const)Object.defineProperty(globalThis,key,{value:dom.window[key],configurable:true});
const {isFileDoc,makeDoc}=await import('./model.ts');after(()=>dom.window.close());
test('native validator refuses duplicate parsed names regardless of quoting, case or entity encoding without mutating input',()=>{
 for(const html of ['<p><span data-doc-bookmark=Target></span><span DATA-DOC-BOOKMARK="target"></span></p>',"<p><span data-doc-bookmark='T&#97;rget'></span><span data-doc-bookmark=Target></span></p>",'<p><span data-doc-bookmark="T&#x61;rget"></span><span data-doc-bookmark="Target"></span></p>']){const file={...makeDoc('docs'),html},before=JSON.stringify(file);assert.equal(isFileDoc(file),false);assert.equal(JSON.stringify(file),before)}
});
test('ordinary and valid bookmark native projects remain compatible and bounded',()=>{
 assert.equal(isFileDoc(makeDoc('docs')),true);assert.equal(isFileDoc({...makeDoc('docs'),html:'<p><span data-doc-bookmark="Target"></span>Text <a href="#Target">Go</a></p>'}),true);
 const spans=Array.from({length:1001},(_,i)=>'<span data-doc-bookmark="Bookmark'+i+'"></span>');assert.equal(isFileDoc({...makeDoc('docs'),html:'<p>'+spans.join('')+'</p>'}),false);
 assert.equal(isFileDoc({...makeDoc('docs'),html:'<p>'+spans.slice(0,1000).join('')+'</p>'}),true);
});
