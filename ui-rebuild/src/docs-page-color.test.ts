import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {unzipSync,strFromU8} from 'fflate';
const dom=new JSDOM('<!doctype html><body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','DOMParser','MutationObserver','getComputedStyle'] as const)Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
const {createDocsEditor}=await import('./docs-engine.ts');const {applyDocsPageLayout,readDocsPageLayout}=await import('./docs-page-history.ts');const {defaultDocsPageLayout,isDocsPageLayout}=await import('./docs-page-layout.ts');const {exportDocsDocx}=await import('./docs-docx.ts');const {importDocsDocx}=await import('./docs-docx-import.ts');const {makeDoc,isFileDoc}=await import('./model.ts');
after(()=>dom.window.close());
function withEditor(fn:(editor:ReturnType<typeof createDocsEditor>)=>void){const editor=createDocsEditor('<p>Page color test</p>');try{fn(editor)}finally{editor.destroy()}}
test('solid RGB page colors validate and native layout metadata remains optional',()=>{
 const doc=makeDoc('docs');assert.equal(Object.hasOwn(defaultDocsPageLayout,'pageColor'),false);assert.equal(isFileDoc(doc),true);
 for(const color of ['red','#FFF','transparent','url(x)',null,42,'#12345g']){const layout={...defaultDocsPageLayout,pageColor:color};assert.equal(isDocsPageLayout(layout),false);assert.equal(isFileDoc({...doc,pageLayout:layout}),false)}
 assert.equal(isFileDoc({...doc,pageLayout:{...defaultDocsPageLayout,pageColor:'#ddebf7'}}),true);
});
test('page color shares isolated document undo with typing, margins and orientation without changing HTML',()=>withEditor(editor=>{
 editor.commands.setTextSelection(editor.state.doc.content.size-1);editor.commands.insertContent(' before');const text=editor.getHTML();const colored={...defaultDocsPageLayout,margins:{...defaultDocsPageLayout.margins},pageColor:'#ddebf7'};assert.equal(applyDocsPageLayout(editor,colored),true);assert.equal(readDocsPageLayout(editor)?.pageColor,'#DDEBF7');assert.equal(editor.getHTML(),text);assert.equal(applyDocsPageLayout(editor,colored),false);
 editor.commands.insertContent(' after');editor.commands.undo();assert.equal(editor.getHTML(),text);assert.equal(readDocsPageLayout(editor)?.pageColor,'#DDEBF7');editor.commands.undo();assert.equal(readDocsPageLayout(editor),undefined);assert.equal(editor.getHTML(),text);editor.commands.redo();assert.equal(readDocsPageLayout(editor)?.pageColor,'#DDEBF7');
 const current=readDocsPageLayout(editor)!;applyDocsPageLayout(editor,{...current,orientation:'Landscape',margins:{...current.margins,left:12.7}});assert.equal(readDocsPageLayout(editor)?.pageColor,'#DDEBF7');editor.commands.undo();assert.equal(readDocsPageLayout(editor)?.orientation,'Portrait');assert.equal(readDocsPageLayout(editor)?.pageColor,'#DDEBF7');
 const {pageColor:_color,...plain}=readDocsPageLayout(editor)!;assert.equal(applyDocsPageLayout(editor,plain),true);assert.equal(readDocsPageLayout(editor)?.pageColor,undefined);editor.commands.undo();assert.equal(readDocsPageLayout(editor)?.pageColor,'#DDEBF7');
}));
test('native JSON and real DOCX backgrounds retain exact RGB color on export/import',()=>withEditor(editor=>{
 applyDocsPageLayout(editor,{...defaultDocsPageLayout,margins:{...defaultDocsPageLayout.margins},pageColor:'#123456'});const doc={...makeDoc('docs'),html:editor.getHTML(),pageLayout:readDocsPageLayout(editor)};const native=JSON.parse(JSON.stringify(doc));assert.equal(isFileDoc(native),true);const reopened=createDocsEditor(native.html,native.pageLayout);try{assert.equal(readDocsPageLayout(reopened)?.pageColor,'#123456')}finally{reopened.destroy()}
 const bytes=exportDocsDocx(editor),xml=strFromU8(unzipSync(bytes)['word/document.xml']);assert.match(xml,/<w:background w:color="123456"\/>/);const imported=importDocsDocx(bytes);assert.equal(imported.pageLayout?.pageColor,'#123456');assert.ok(!imported.warnings.some(warning=>/page background/i.test(warning)));const roundtrip=createDocsEditor(imported.html,imported.pageLayout);try{assert.equal(readDocsPageLayout(roundtrip)?.pageColor,'#123456')}finally{roundtrip.destroy()}
}));
test('invalid color application changes no content, layout or undo state',()=>withEditor(editor=>{
 const before=editor.getJSON();assert.equal(applyDocsPageLayout(editor,{...defaultDocsPageLayout,pageColor:'red'}),false);assert.deepEqual(editor.getJSON(),before);assert.equal(editor.can().undo(),false);
}));
