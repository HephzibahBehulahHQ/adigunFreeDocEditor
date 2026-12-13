import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{pretendToBeVisual:true});
for(const key of ['window','document','navigator','Node','HTMLElement','Element','MutationObserver','getComputedStyle'])Object.defineProperty(globalThis,key,{value:dom.window[key],configurable:true});
const {createSlideTextEditor,readSlideRich}=await import('../src/slides-text-engine.ts');
const {applySlideFontPatch,captureSlideFontSettings,readSlideFontValues,validSlideFontPatch}=await import('../src/slides-font-settings.ts');
test('font patch preserves unaffected marks, explicit mixed color, one transaction and bounded profile',()=>{
 const editor=createSlideTextEditor('abc',{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'a',marks:[{type:'underline'},{type:'textStyle',attrs:{color:'#FF0000',fontSize:'20pt'}}]},{type:'text',text:'bc',marks:[{type:'textStyle',attrs:{color:'#0000FF',fontSize:'20pt'}}]}]}]});editor.commands.setTextSelection({from:1,to:4});
 assert.equal(readSlideFontValues(editor).color,null);assert.equal(readSlideFontValues(editor).size,'20');let transactions=0;editor.on('update',()=>transactions++);
 assert.equal(applySlideFontPatch(editor,{family:'Arial',style:'Bold Italic',size:'21.5'}),true);assert.equal(transactions,1);const rich=readSlideRich(editor);assert.ok(rich.content[0].content[0].marks.some(mark=>mark.type==='underline'));assert.equal(readSlideFontValues(editor).color,null);assert.equal(readSlideFontValues(editor).family,'Arial');assert.equal(readSlideFontValues(editor).style,'Bold Italic');
 for(const patch of [{},{size:'0'},{size:'401'},{size:'12.001'},{family:'Bad'},{style:'Oblique'},{color:'red'},{unknown:'x'}])assert.equal(validSlideFontPatch(patch),false);editor.destroy();
});
test('captures reject identity, busy, changed document and selection away-and-back',()=>{const editor=createSlideTextEditor('abc');editor.commands.setTextSelection({from:1,to:3});let token='a';const binding={identity:()=>token,apply:(_editor,operation)=>operation()},snapshot=captureSlideFontSettings(editor,binding);assert.ok(snapshot.valid(editor,binding));assert.equal(snapshot.valid(editor,binding,true),false);token='b';assert.equal(snapshot.valid(editor,binding),false);token='a';editor.commands.setTextSelection({from:1,to:2});editor.commands.setTextSelection({from:1,to:3});assert.equal(snapshot.valid(editor,binding),false);const next=captureSlideFontSettings(editor,binding);editor.commands.insertContent('z');assert.equal(next.valid(editor,binding),false);editor.destroy()});
