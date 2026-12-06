import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','DOMParser','MutationObserver','getComputedStyle'] as const)Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
const {createDocsEditor,insertDocsLink}=await import('./docs-engine.ts');const {addDocsBookmark}=await import('./docs-bookmarks.ts');const {validDocsLinkAddress}=await import('./docs-links.ts');
after(()=>dom.window.close());
function withEditor(fn:(editor:ReturnType<typeof createDocsEditor>)=>void){const editor=createDocsEditor('<p><strong>Alpha</strong> beta</p><p>Text</p>');try{fn(editor)}finally{editor.destroy()}}
test('validates external targets before any content or history mutation',()=>withEditor(editor=>{
 const before=editor.getJSON();for(const address of ['javascript:alert(1)','data:text/html,test','file:///tmp/x','https://','http:example.test','mailto:','tel:','https://ok.test/\nnext','#Missing','http://[bad','x'.repeat(8193)]){assert.equal(insertDocsLink(editor,address,'Link'),false);assert.deepEqual(editor.getJSON(),before);assert.equal(editor.can().undo(),false)}
 for(const address of ['https://example.test/a?b=1','http://localhost:3000','mailto:person@example.test','tel:+4412345678'])assert.equal(validDocsLinkAddress(address),true);
}));
test('external links preserve selected formatting and isolate both surrounding typing undo events',()=>withEditor(editor=>{
 editor.commands.setTextSelection(1);editor.commands.insertContent('typed ');const typed=editor.getJSON();editor.commands.setTextSelection({from:7,to:12});assert.equal(insertDocsLink(editor,'https://example.test'),true);const linked=editor.getJSON();const marks=linked.content![0].content!.find(node=>node.text==='Alpha')!.marks!;assert.ok(marks.some(mark=>mark.type==='bold'));assert.ok(marks.some(mark=>mark.type==='link'&&mark.attrs?.href==='https://example.test'));
 editor.commands.setTextSelection(editor.state.doc.content.size-1);editor.commands.insertContent(' after');editor.commands.undo();assert.deepEqual(editor.getJSON(),linked);editor.commands.undo();assert.deepEqual(editor.getJSON(),typed);editor.commands.undo();assert.equal(editor.getText(),'Alpha beta\n\nText');editor.commands.redo();editor.commands.redo();assert.deepEqual(editor.getJSON(),linked);
}));
test('internal links resolve existing case-insensitive bookmark targets and preserve selected text',()=>withEditor(editor=>{
 addDocsBookmark(editor,'Start');editor.commands.setTextSelection({from:2,to:7});const text=editor.getText();assert.equal(insertDocsLink(editor,'#start'),true);assert.equal(editor.getText(),text);const first=editor.getJSON().content![0].content!.find(node=>node.text==='Alpha')!;assert.ok(first.marks?.some(mark=>mark.type==='link'&&mark.attrs?.href==='#Start'));assert.ok(first.marks?.some(mark=>mark.type==='bold'));assert.match(editor.getHTML(),/href="#Start"/);
 const reopened=createDocsEditor(editor.getHTML());try{assert.match(reopened.getHTML(),/href="#Start"/)}finally{reopened.destroy()}
}));
test('inserted display text retains active marks and read-only destinations reject edits',()=>withEditor(editor=>{
 editor.commands.setTextSelection(3);assert.equal(insertDocsLink(editor,'mailto:user@example.test','Email'),true);const inserted=editor.getJSON().content![0].content!.find(node=>node.text?.includes('Email'))!;assert.ok(inserted.marks?.some(mark=>mark.type==='bold'));const before=editor.getJSON();editor.setEditable(false);assert.equal(insertDocsLink(editor,'https://example.test','Blocked'),false);assert.deepEqual(editor.getJSON(),before);
}));

test('labeled own-target replacement refuses before transactions while unlabeled format wrapping preserves its anchor',()=>withEditor(editor=>{
 addDocsBookmark(editor,'Start');editor.commands.selectAll();const before=editor.getJSON(),selection=editor.state.selection;let transactions=0;const changed=()=>transactions++;editor.on('transaction',changed);assert.equal(insertDocsLink(editor,'#Start','Go'),false);editor.off('transaction',changed);assert.equal(transactions,0);assert.deepEqual(editor.getJSON(),before);assert.ok(editor.state.selection.eq(selection));
 assert.equal(insertDocsLink(editor,'#Start'),true);assert.equal(editor.getText(),'Alpha beta\n\nText');assert.match(editor.getHTML(),/data-doc-bookmark="Start"/);assert.match(editor.getHTML(),/href="#Start"/);editor.commands.undo();assert.deepEqual(editor.getJSON(),before);editor.commands.undo();assert.doesNotMatch(editor.getHTML(),/data-doc-bookmark/);
}));
