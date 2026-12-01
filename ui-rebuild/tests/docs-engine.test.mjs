import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','DOMParser','MutationObserver','getComputedStyle']){
 const value=typeof dom.window[key]==='function'&&key==='getComputedStyle'?dom.window[key].bind(dom.window):dom.window[key];
 Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
}
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
const {createDocsEditor,runDocsCommand,insertDocsTable,insertDocsLink,ensureDocsSession,setDocsChangeHandler,destroyDocsSessions,docsOutline,docsWordCount}=await import('../src/docs-engine.ts');
after(()=>{destroyDocsSessions();dom.window.close()});
function withEditor(html,fn){const editor=createDocsEditor(html);try{fn(editor)}finally{editor.destroy()}}

test('toolbar formatting applies to the selected text and retains semantic marks',()=>withEditor('<p>Hello world</p>',editor=>{
 editor.commands.setTextSelection({from:1,to:6});
 for(const c of ['bold','italic','underline','strikeThrough'])assert.equal(runDocsCommand(editor,c),true);
 assert.equal(editor.getJSON().content[0].content[0].text,'Hello');
 assert.deepEqual(editor.getJSON().content[0].content[0].marks.map(m=>m.type).sort(),['bold','italic','strike','underline']);
 assert.equal(editor.getJSON().content[0].content[1].marks,undefined);
 runDocsCommand(editor,'fontName','Arial');runDocsCommand(editor,'fontSize','4');runDocsCommand(editor,'foreColor','#e11d48');runDocsCommand(editor,'hiliteColor','#fff09b');
 assert.equal(editor.getAttributes('textStyle').fontFamily,'Arial');assert.equal(editor.getAttributes('textStyle').fontSize,'14pt');assert.equal(editor.isActive('highlight'),true);
 runDocsCommand(editor,'clearFormatting');assert.equal(editor.isActive('bold'),false);assert.equal(editor.isActive('highlight'),false);
}));

test('undo and redo operate on this document and restore content',()=>withEditor('<p>Original</p>',editor=>{
 editor.commands.setTextSelection(9);runDocsCommand(editor,'insertText',' changed');assert.equal(editor.getText(),'Original changed');
 assert.equal(runDocsCommand(editor,'undo'),true);assert.equal(editor.getText(),'Original');assert.equal(runDocsCommand(editor,'redo'),true);assert.equal(editor.getText(),'Original changed');
}));

test('document sessions preserve history across detach/remount without contaminating another document',()=>{
 const a=ensureDocsSession('first','<p>First</p>'),b=ensureDocsSession('second','<p>Second</p>');
 a.commands.setTextSelection(6);runDocsCommand(a,'insertText',' edited');
 const host=document.createElement('div');host.appendChild(a.view.dom);host.remove();
 const restored=ensureDocsSession('first','<p>Stale content must not replace the session</p>');
 assert.equal(restored,a);assert.equal(a.getText(),'First edited');assert.equal(b.getText(),'Second');
 assert.equal(runDocsCommand(restored,'undo'),true);assert.equal(a.getText(),'First');
});

test('real table structure and cell content survive HTML native roundtrip',()=>withEditor('<p>Table example</p>',editor=>{
 editor.commands.setTextSelection(1);assert.equal(insertDocsTable(editor,2,3),true);
 const table=editor.getJSON().content.find(n=>n.type==='table');assert.equal(table.content.length,2);assert.equal(table.content[0].content.length,3);assert.equal(table.content[0].content[0].type,'tableHeader');
 const html=editor.getHTML();withEditor(html,other=>{const restored=other.getJSON().content.find(n=>n.type==='table');assert.equal(restored.content.length,2);assert.equal(restored.content[1].content.length,3)});
 assert.equal(insertDocsTable(editor,0,3),false);assert.equal(insertDocsTable(editor,2,11),false);
}));

test('links reject executable schemes and preserve a safe label and URL',()=>withEditor('<p>Start</p>',editor=>{
 assert.equal(insertDocsLink(editor,'javascript:alert(1)','Bad'),false);assert.equal(insertDocsLink(editor,'https://example.com','Example'),true);
 assert.match(editor.getHTML(),/href="https:\/\/example.com"/);assert.match(editor.getHTML(),/>Example<\/a>/);
}));

test('import sanitisation removes handlers and unsafe links before schema parsing',()=>withEditor('<p onclick="alert(1)">Safe text</p><script>window.injected=true</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">Text</a>',editor=>{
 const html=editor.getHTML();assert.doesNotMatch(html,/onclick|onerror|javascript:|<script/);assert.ok(editor.getText().includes('Safe text'));
}));

test('headings, lists, alignment, scripts and page breaks are actual document nodes/marks',()=>withEditor('<p>Heading</p><p>Second paragraph</p>',editor=>{
 editor.commands.setTextSelection({from:1,to:8});runDocsCommand(editor,'formatBlock','h2');runDocsCommand(editor,'justifyCenter');
 assert.deepEqual(docsOutline(editor).map(h=>[h.title,h.level]),[['Heading',2]]);assert.equal(editor.getAttributes('heading').textAlign,'center');
 runDocsCommand(editor,'subscript');assert.equal(editor.isActive('subscript'),true);runDocsCommand(editor,'superscript');assert.equal(editor.isActive('superscript'),true);
 editor.commands.setTextSelection(editor.state.doc.content.size-1);runDocsCommand(editor,'insertUnorderedList');assert.equal(editor.isActive('bulletList'),true);
 runDocsCommand(editor,'pageBreak');assert.ok(editor.getHTML().includes('data-page-break'));
 withEditor(editor.getHTML(),other=>{assert.ok(other.getHTML().includes('data-page-break'));assert.equal(docsOutline(other)[0].title,'Heading')});
 assert.ok(docsWordCount(editor)>=3);
}));

test('paragraph indentation and the approved lead style survive native roundtrip',()=>withEditor('<p class="lead">Lead paragraph</p>',editor=>{
 editor.commands.setTextSelection(3);assert.equal(runDocsCommand(editor,'indent'),true);assert.equal(editor.getAttributes('paragraph').indent,24);
 withEditor(editor.getHTML(),other=>{assert.equal(other.getJSON().content[0].attrs.indent,24);assert.equal(other.getJSON().content[0].attrs.class,'lead')});
 assert.equal(runDocsCommand(editor,'outdent'),true);assert.equal(editor.getAttributes('paragraph').indent,0);
}));

test('font growth and shrinking advance through supported point sizes',()=>withEditor('<p>Font size</p>',editor=>{
 editor.commands.selectAll();runDocsCommand(editor,'fontSize','11pt');runDocsCommand(editor,'growFont');assert.equal(editor.getAttributes('textStyle').fontSize,'12pt');runDocsCommand(editor,'growFont');assert.equal(editor.getAttributes('textStyle').fontSize,'14pt');runDocsCommand(editor,'shrinkFont');assert.equal(editor.getAttributes('textStyle').fontSize,'12pt');
}));

test('inserted image data and alternative text survive the supported native roundtrip',()=>withEditor('<p>Picture</p>',editor=>{
 const src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
 editor.commands.setImage({src,alt:'One-pixel sample'});
 withEditor(editor.getHTML(),other=>{const image=other.getJSON().content.find(n=>n.type==='image');assert.equal(image.attrs.src,src);assert.equal(image.attrs.alt,'One-pixel sample')});
}));

test('all specified font families and four paragraph alignments persist in document state',()=>withEditor('<p>Formatting</p>',editor=>{
 editor.commands.selectAll();
 for(const family of ['Calibri','Arial','Times New Roman','Inter']){runDocsCommand(editor,'fontName',family);assert.equal(editor.getAttributes('textStyle').fontFamily,family)}
 for(const [command,alignment]of[['justifyLeft','left'],['justifyCenter','center'],['justifyRight','right'],['justifyFull','justify']]){runDocsCommand(editor,command);assert.equal(editor.getAttributes('paragraph').textAlign,alignment)}
 runDocsCommand(editor,'insertOrderedList');assert.equal(editor.getJSON().content[0].type,'orderedList');editor.commands.setTextSelection(3);assert.equal(editor.isActive('orderedList'),true);
}));

test('an empty document has zero words and supports typing with stored formatting',()=>withEditor('<p></p>',editor=>{
 assert.equal(docsWordCount(editor),0);runDocsCommand(editor,'bold');runDocsCommand(editor,'insertText','My document');assert.equal(docsWordCount(editor),2);assert.match(editor.getHTML(),/<strong>My document<\/strong>/);
}));

test('background document changes still notify the native model while its view is detached',()=>{
 const editor=ensureDocsSession('background','<p>Original</p>');let html='';setDocsChangeHandler('background',value=>{html=value});
 const host=document.createElement('div');host.appendChild(editor.view.dom);host.remove();
 editor.commands.setTextSelection(9);runDocsCommand(editor,'insertText',' from callback');assert.ok(html.includes('Original from callback'));
});

test('native Ctrl+B uses the structured editor keymap on the selected text',()=>withEditor('<p>Keyboard</p>',editor=>{
 editor.commands.selectAll();editor.view.dom.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'b',code:'KeyB',ctrlKey:true,bubbles:true,cancelable:true}));assert.equal(editor.isActive('bold'),true);
}));
