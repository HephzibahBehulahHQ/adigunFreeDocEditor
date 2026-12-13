import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('../work/docs-font-settings/',import.meta.url));
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','DOMParser','MutationObserver','getComputedStyle'])Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
const {createDocsEditor}=await import('../src/docs-engine.ts');
const {captureDocsFontSettings,applyDocsFontSettings,validateDocsFontPatch}=await import('../src/docs-font-settings.ts');
const {exportDocsDocx}=await import('../src/docs-docx.ts');const {importDocsDocx}=await import('../src/docs-docx-import.ts');
after(()=>dom.window.close());
const snap=e=>({json:e.getJSON(),undo:e.can().undo(),redo:e.can().redo()});
function withEditor(html,fn){const e=createDocsEditor(html);document.body.appendChild(e.view.dom);try{const result=fn(e);if(result?.then)return result.finally(()=>e.destroy());e.destroy();return result}catch(error){e.destroy();throw error}}
test('selected mixed runs retain unrelated marks/attributes, and typing has independent undo steps',()=>withEditor('<p><strong><span style="color:#ff0000;font-size:12pt">Alpha</span></strong> <em><span style="color:#0000ff;font-size:18pt">Beta</span></em></p><p>Unchanged</p>',e=>{
 e.commands.setTextSelection(1);e.commands.insertContent('PRE ');const before=e.getJSON();e.commands.setTextSelection({from:5,to:15});const snapshot=captureDocsFontSettings(e);assert.equal(applyDocsFontSettings(snapshot,e,{fontFamily:'Arial'}),true);const applied=e.getJSON();assert.equal(applied.content[0].content[1].marks.some(mark=>mark.type==='bold'),true);assert.match(e.getHTML(),/color: rgb\(255, 0, 0\)/);assert.match(e.getHTML(),/18pt/);assert.equal(applied.content[1].content[0].text,'Unchanged');e.commands.setTextSelection(15);e.commands.insertContent('POST');e.commands.undo();assert.deepEqual(e.getJSON(),applied);e.commands.undo();assert.deepEqual(e.getJSON(),before);e.commands.redo();assert.deepEqual(e.getJSON(),applied);
}));
test('validates all input before mutation and rejects no-op without history',()=>withEditor('<p><span style="font-family:Arial">Text</span></p>',e=>{
 e.commands.setTextSelection({from:1,to:5});const source=captureDocsFontSettings(e),before=snap(e);
 for(const patch of [{},{fontFamily:'Arial; color:red'},{fontSize:'12.3'},{fontSize:'201pt'},{fontSize:'Infinity'},{color:'red'},{bold:true}]){assert.throws(()=>applyDocsFontSettings(source,e,patch));assert.deepEqual(snap(e),before)}
 assert.equal(applyDocsFontSettings(source,e,{fontFamily:'Arial'}),false);assert.deepEqual(snap(e),before);assert.deepEqual(validateDocsFontPatch({fontSize:'12.5',color:'#AABBCC'}),{fontSize:'12.5pt',color:'#aabbcc'});
}));
test('rejects collapsed/read-only/destroyed/other-document and selection/content revisions even after returning',()=>{
 withEditor('<p>Alpha Beta</p>',e=>{assert.throws(()=>captureDocsFontSettings(e));e.commands.setTextSelection({from:1,to:6});const source=captureDocsFontSettings(e);e.commands.setTextSelection({from:2,to:6});e.commands.setTextSelection({from:1,to:6});const before=snap(e);assert.throws(()=>applyDocsFontSettings(source,e,{color:'#00ff00'}),/changed/);assert.deepEqual(snap(e),before);const second=captureDocsFontSettings(e);e.commands.insertContent('other');e.commands.undo();e.commands.setTextSelection({from:1,to:6});assert.throws(()=>applyDocsFontSettings(second,e,{color:'#00ff00'}),/changed/);e.setEditable(false);assert.throws(()=>captureDocsFontSettings(e));});
 const a=createDocsEditor('<p>A</p>'),b=createDocsEditor('<p>B</p>');try{a.commands.setTextSelection({from:1,to:2});const source=captureDocsFontSettings(a);assert.throws(()=>applyDocsFontSettings(source,b,{color:'#00ff00'}),/no longer/);a.destroy();assert.throws(()=>applyDocsFontSettings(source,a,{color:'#00ff00'}),/no longer/)}finally{if(!a.isDestroyed)a.destroy();b.destroy()}
});
test('unsupported code selection refuses atomically without changing earlier valid text',()=>withEditor('<p>Text</p><pre><code>Code</code></pre>',e=>{e.commands.setTextSelection({from:1,to:e.state.doc.content.size-1});const before=snap(e);assert.throws(()=>applyDocsFontSettings(captureDocsFontSettings(e),e,{color:'#00ff00'}),/cannot accept/);assert.deepEqual(snap(e),before)}));
test('combined family/size/color survives native HTML and DOCX roundtrip',async()=>withEditor('<p><strong>Roundtrip</strong></p>',async e=>{
 e.commands.setTextSelection({from:1,to:10});applyDocsFontSettings(captureDocsFontSettings(e),e,{fontFamily:'Arial',fontSize:'24',color:'#1267ab'});const html=e.getHTML(),native=createDocsEditor(html);try{assert.equal(native.getHTML(),html);const bytes=await exportDocsDocx(native);mkdirSync(out,{recursive:true});writeFileSync(out+'font-settings.docx',bytes);const imported=importDocsDocx(bytes),other=createDocsEditor(imported.html);try{const marks=other.getJSON().content[0].content[0].marks;assert.ok(marks.some(m=>m.type==='bold'));const attrs=marks.find(m=>m.type==='textStyle').attrs;assert.equal(attrs.fontFamily,'Arial');assert.equal(attrs.fontSize,'24pt');assert.match(attrs.color,/^(#1267ab|rgb\(18, 103, 171\))$/)}finally{other.destroy()}}finally{native.destroy()}
}));

test('equivalent serialized color is a no-op',()=>withEditor('<p><span style="color:rgb(18,103,171)">Color</span></p>',e=>{e.commands.setTextSelection({from:1,to:6});const before=snap(e);assert.equal(applyDocsFontSettings(captureDocsFontSettings(e),e,{color:'#1267ab'}),false);assert.deepEqual(snap(e),before)}));
