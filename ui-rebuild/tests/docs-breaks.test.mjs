import {fileURLToPath} from 'node:url';
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','DOMParser','MutationObserver','getComputedStyle'])Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
const {createDocsEditor,runDocsCommand}=await import('../src/docs-engine.ts');const {docsBreakCommands,canInsertDocsBreak,insertDocsBreak}=await import('../src/docs-breaks.ts');const {Plugin}=await import('@tiptap/pm/state');const {exportDocsDocx}=await import('../src/docs-docx.ts');const {importDocsDocx}=await import('../src/docs-docx-import.ts');
after(()=>dom.window.close());
const state=e=>({json:e.getJSON(),selection:e.state.selection.toJSON(),undo:e.can().undo(),redo:e.can().redo()});
function withEditor(html,fn){const e=createDocsEditor(html);document.body.appendChild(e.view.dom);try{const result=fn(e);if(result?.then)return result.finally(()=>e.destroy());e.destroy();return result}catch(error){e.destroy();throw error}}
function count(e,type){let value=0;e.state.doc.descendants(node=>{if(node.type.name===type)value++});return value}
const source='<p><strong><span style="font-family:Arial;font-size:18pt;color:#123456">Alpha Beta</span></strong></p><p>Unchanged</p>';
test('only the four actual Page/Line Break leaves are connected',()=>assert.deepEqual(docsBreakCommands,{'docs.insert.breaks.page-break':'page','docs.insert.breaks.line-break':'line','docs.page-layout.breaks.page-break':'page','docs.page-layout.breaks.line-break':'line'}));
test('preflight builds the real existing transaction without dispatch, content, selection or history changes',()=>withEditor(source,e=>{
 e.commands.setTextSelection(5);let transactions=0;e.on('transaction',()=>transactions++);const before=state(e);for(const kind of ['page','line']){assert.equal(canInsertDocsBreak(e,kind),true);assert.deepEqual(state(e),before)}assert.equal(transactions,0);
}));
test('Page and Line Break match existing insertContent/Shift+Enter command semantics at start/middle/end and ranges',()=>{
 for(const kind of ['page','line'])for(const selection of [1,5,11,{from:3,to:8}]){
  const raw=createDocsEditor(source),connected=createDocsEditor(source);try{raw.commands.setTextSelection(selection);connected.commands.setTextSelection(selection);assert.equal(kind==='page'?runDocsCommand(raw,'pageBreak'):raw.commands.setHardBreak(),true);assert.equal(insertDocsBreak(connected,kind),true);assert.deepEqual(connected.getJSON(),raw.getJSON());assert.deepEqual(connected.state.selection.toJSON(),raw.state.selection.toJSON());assert.equal(count(connected,kind==='page'?'pageBreak':'hardBreak'),1)}finally{raw.destroy();connected.destroy()}
 }
});
test('each insertion is isolated from typing on both sides in one undo/redo step',()=>{
 for(const kind of ['page','line'])withEditor(source,e=>{e.commands.setTextSelection(3);e.commands.insertContent('PRE');const before=e.getJSON();assert.equal(insertDocsBreak(e,kind),true);const inserted=e.getJSON();e.commands.insertContent('POST');const after=e.getJSON();e.commands.undo();assert.deepEqual(e.getJSON(),inserted);e.commands.undo();assert.deepEqual(e.getJSON(),before);e.commands.redo();assert.deepEqual(e.getJSON(),inserted);e.commands.redo();assert.deepEqual(e.getJSON(),after)});
});
test('list/table line breaks and existing trailing caret-paragraph normalization are real accepted changes',()=>{
 for(const html of ['<ul><li><p>List text</p></li></ul>','<table><tbody><tr><td><p>Cell text</p></td></tr></tbody></table>'])for(const kind of ['page','line'])withEditor(html,e=>{let position;e.state.doc.descendants((node,offset)=>{if(position===undefined&&node.isText)position=offset+2});e.commands.setTextSelection(position);const raw=createDocsEditor(html);try{raw.commands.setTextSelection(position);kind==='page'?runDocsCommand(raw,'pageBreak'):raw.commands.setHardBreak();assert.equal(insertDocsBreak(e,kind),true);assert.deepEqual(e.getJSON(),raw.getJSON());assert.equal(count(e,kind==='page'?'pageBreak':'hardBreak'),1);assert.equal(e.state.doc.lastChild.type.name,'paragraph')}finally{raw.destroy()}});
});
test('read-only/destroyed/node-selection/unsupported-code/unknown commands refuse without changing undo or redo',()=>{
 withEditor(source,e=>{e.commands.setTextSelection(2);e.commands.insertContent('x');e.commands.undo();e.setEditable(false);const before=state(e);assert.equal(canInsertDocsBreak(e,'page'),false);assert.equal(insertDocsBreak(e,'page'),false);assert.deepEqual(state(e),before)});
 withEditor('<p>A</p><hr><p>B</p>',e=>{e.commands.setNodeSelection(3);const before=state(e);assert.equal(insertDocsBreak(e,'page'),false);assert.deepEqual(state(e),before)});
 withEditor('<pre><code>Code</code></pre>',e=>{e.commands.setTextSelection(2);const before=state(e);assert.equal(canInsertDocsBreak(e,'line'),false);assert.equal(insertDocsBreak(e,'line'),false);assert.equal(insertDocsBreak(e,'column'),false);assert.deepEqual(state(e),before)});
 const e=createDocsEditor(source);e.destroy();assert.equal(canInsertDocsBreak(e,'page'),false);assert.equal(insertDocsBreak(e,'page'),false);assert.equal(insertDocsBreak(undefined,'line'),false);
});
test('latest access is checked before and after building, and changed editor state cannot be dispatched over',()=>withEditor(source,e=>{
 e.commands.setTextSelection(5);e.commands.insertContent('x');e.commands.undo();const before=state(e);assert.equal(insertDocsBreak(e,'page',()=>false),false);assert.deepEqual(state(e),before);let checks=0;assert.equal(insertDocsBreak(e,'line',()=>++checks===1),false);assert.equal(checks,2);assert.deepEqual(state(e),before);checks=0;assert.equal(insertDocsBreak(e,'page',()=>{if(++checks===2)e.commands.setTextSelection(2);return true}),false);assert.deepEqual(e.getJSON(),before.json);assert.equal(count(e,'pageBreak'),0);
}));
test('plugin-refused root transaction cannot produce successful insertion or consume redo',()=>withEditor(source,e=>{
 e.commands.setTextSelection(3);e.commands.insertContent('x');e.commands.undo();e.registerPlugin(new Plugin({filterTransaction:tr=>!tr.docChanged}));const before=state(e);assert.equal(before.redo,true);for(const kind of ['page','line']){assert.equal(insertDocsBreak(e,kind),false);assert.deepEqual(state(e),before)}
}));
test('inserted genuine Page/Line Break survive native HTML and DOCX with unchanged text/source marks',async()=>withEditor(source,async e=>{
 e.commands.setTextSelection(6);assert.equal(insertDocsBreak(e,'line'),true);e.commands.setTextSelection(e.state.doc.content.size-1);assert.equal(insertDocsBreak(e,'page'),true);e.commands.insertContent('After page break');const html=e.getHTML(),native=createDocsEditor(html);try{assert.equal(native.getHTML(),html);assert.equal(count(native,'pageBreak'),1);assert.equal(count(native,'hardBreak'),1);const bytes=await exportDocsDocx(native),out=fileURLToPath(new URL('../work/docs-breaks/',import.meta.url));mkdirSync(out,{recursive:true});writeFileSync(out+'breaks.docx',bytes);const imported=createDocsEditor(importDocsDocx(bytes).html);try{assert.equal(count(imported,'pageBreak'),1);assert.equal(count(imported,'hardBreak'),1);assert.ok(imported.getText().includes('Unchanged'));assert.ok(imported.getText().includes('After page break'));assert.ok(imported.getJSON().content[0].content.some(node=>node.marks?.some(mark=>mark.type==='bold')));assert.equal(imported.getJSON().content[0].content[0].marks.find(mark=>mark.type==='textStyle').attrs.fontFamily,'Arial')}finally{imported.destroy()}}finally{native.destroy()}
}));

test('whole-document Select All replacement retains existing command semantics and remains undoable',()=>{
 for(const kind of ['page','line'])withEditor(source,e=>{const raw=createDocsEditor(source);try{const before=e.getJSON();e.commands.selectAll();raw.commands.selectAll();const success=kind==='page'?runDocsCommand(raw,'pageBreak'):raw.commands.setHardBreak();assert.equal(success,true);assert.equal(canInsertDocsBreak(e,kind),true);assert.equal(insertDocsBreak(e,kind),true);assert.deepEqual(e.getJSON(),raw.getJSON());assert.equal(count(e,kind==='page'?'pageBreak':'hardBreak'),1);e.commands.undo();assert.deepEqual(e.getJSON(),before)}finally{raw.destroy()}});
});

test('same-content break replacement is a no-op that preserves existing redo',()=>{
 for(const [kind,html,position]of [['page','<div data-page-break="true"></div><p></p>',2],['line','<p><br></p>',1]])withEditor(html,e=>{e.commands.selectAll();assert.equal(insertDocsBreak(e,kind),true);e.commands.setTextSelection(position);e.commands.insertContent('x');e.commands.undo();e.commands.selectAll();const before=state(e);assert.equal(before.redo,true);assert.equal(canInsertDocsBreak(e,kind),false,kind+' '+JSON.stringify(before.json));assert.equal(insertDocsBreak(e,kind),false);assert.deepEqual(state(e),before)});
});
