import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {unzipSync,strFromU8} from 'fflate';
const dom=new JSDOM('<!doctype html><body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','DOMParser','MutationObserver','getComputedStyle'] as const)Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
const {createDocsEditor}=await import('./docs-engine.ts');
const {addDocsBookmark,removeDocsBookmark,listDocsBookmarks,gotoDocsBookmark,insertDocsCrossReference}=await import('./docs-bookmarks.ts');
const {exportDocsDocx}=await import('./docs-docx.ts');const {importDocsDocx}=await import('./docs-docx-import.ts');
after(()=>dom.window.close());
function withEditor(fn:(editor:ReturnType<typeof createDocsEditor>)=>void){const editor=createDocsEditor('<p>Destination text</p><p>Reference here</p>');try{fn(editor)}finally{editor.destroy()}}
test('add/list/goto preserves text, rejects invalid and duplicate names and has isolated undo',()=>withEditor(editor=>{
 editor.commands.setTextSelection({from:1,to:12});const text=editor.getText();addDocsBookmark(editor,'Start_1');assert.equal(editor.getText(),text);assert.deepEqual(listDocsBookmarks(editor),[{name:'Start_1',position:1}]);
 const before=editor.getJSON();for(const name of ['Start_1','start_1','1name','a b','a'.repeat(41),'','<img>'])assert.throws(()=>addDocsBookmark(editor,name));assert.deepEqual(editor.getJSON(),before);
 editor.commands.setTextSelection(editor.state.doc.content.size-1);gotoDocsBookmark(editor,'Start_1');assert.equal(editor.state.selection.from,2);assert.deepEqual(editor.getJSON(),before);
 editor.commands.undo();assert.deepEqual(listDocsBookmarks(editor),[]);editor.commands.redo();assert.equal(listDocsBookmarks(editor).length,1);
}));
test('references, deletion and typing are separate undo steps and deletion retains reference text',()=>withEditor(editor=>{
 editor.commands.setTextSelection(1);addDocsBookmark(editor,'Target');editor.commands.setTextSelection(editor.state.doc.content.size-1);editor.commands.insertContent(' before');const before=editor.getJSON();insertDocsCrossReference(editor,'Target','Go to target');const linked=editor.getJSON();editor.commands.insertContent(' after');editor.commands.undo();assert.deepEqual(editor.getJSON(),linked);editor.commands.undo();assert.deepEqual(editor.getJSON(),before);editor.commands.redo();
 removeDocsBookmark(editor,'Target');assert.equal(listDocsBookmarks(editor).length,0);assert.ok(editor.getText().includes('Go to target'));assert.doesNotMatch(editor.getHTML(),/href="#/);editor.commands.undo();assert.deepEqual(editor.getJSON(),linked);
}));
test('native and real DOCX round trips retain bookmark and internal hyperlink without external relationship',()=>withEditor(editor=>{
 addDocsBookmark(editor,'Chapter1');editor.commands.setTextSelection(editor.state.doc.content.size-1);insertDocsCrossReference(editor,'Chapter1','Chapter one');const native=createDocsEditor(editor.getHTML());try{assert.deepEqual(listDocsBookmarks(native),listDocsBookmarks(editor));assert.match(native.getHTML(),/href="#Chapter1"/)}finally{native.destroy()}
 const bytes=exportDocsDocx(editor),parts=unzipSync(bytes),xml=strFromU8(parts['word/document.xml']);assert.match(xml,/<w:bookmarkStart w:id="0" w:name="Chapter1"\/>/);assert.match(xml,/<w:bookmarkEnd w:id="0"\/>/);assert.match(xml,/<w:hyperlink w:anchor="Chapter1"/);assert.doesNotMatch(strFromU8(parts['word/_rels/document.xml.rels']),/Target="#Chapter1"/);
 const imported=importDocsDocx(bytes),reopened=createDocsEditor(imported.html);try{assert.equal(listDocsBookmarks(reopened)[0].name,'Chapter1');assert.match(reopened.getHTML(),/href="#Chapter1"/);assert.ok(reopened.getText().includes('Chapter one'))}finally{reopened.destroy()}
}));
test('invalid targets/text and read-only documents do not mutate document or history',()=>withEditor(editor=>{
 const before=editor.getJSON();for(const fn of [()=>insertDocsCrossReference(editor,'Missing','x'),()=>removeDocsBookmark(editor,'Missing'),()=>gotoDocsBookmark(editor,'Missing')])assert.throws(fn);assert.deepEqual(editor.getJSON(),before);assert.equal(editor.can().undo(),false);
 addDocsBookmark(editor,'Valid');const valid=editor.getJSON();for(const text of ['',' ','a'.repeat(1001)])assert.throws(()=>insertDocsCrossReference(editor,'Valid',text));assert.deepEqual(editor.getJSON(),valid);editor.setEditable(false);assert.throws(()=>addDocsBookmark(editor,'Other'));assert.throws(()=>removeDocsBookmark(editor,'Valid'));
}));
test('direct anchor deletion removes orphan links in the same undo event',()=>withEditor(editor=>{
 addDocsBookmark(editor,'Target');editor.commands.setTextSelection(editor.state.doc.content.size-1);insertDocsCrossReference(editor,'Target','Target link');const before=editor.getJSON();const anchor=listDocsBookmarks(editor)[0];editor.commands.deleteRange({from:anchor.position,to:anchor.position+1});assert.doesNotMatch(editor.getHTML(),/href="#/);editor.commands.undo();assert.deepEqual(editor.getJSON(),before);
}));

test('native duplicate bookmarks and duplicate pasted anchors cannot create ambiguous targets',()=>{assert.throws(()=>createDocsEditor('<p><span data-doc-bookmark="Target"></span><span data-doc-bookmark="target"></span>Text</p>'),/duplicate/);withEditor(editor=>{addDocsBookmark(editor,'Target');const before=editor.getJSON();editor.commands.insertContent('<span data-doc-bookmark="target"></span>');assert.deepEqual(editor.getJSON(),before)})});
test('a cross-reference cannot replace its own target',()=>withEditor(editor=>{addDocsBookmark(editor,'Target');editor.commands.selectAll();const before=editor.getJSON();assert.throws(()=>insertDocsCrossReference(editor,'Target','bad replacement'),/own bookmark target/);assert.deepEqual(editor.getJSON(),before)}));
