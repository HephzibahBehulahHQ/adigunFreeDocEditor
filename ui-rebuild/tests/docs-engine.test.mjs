import {sampleMetadataPng} from '../src/tool-metadata.ts';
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
const {readDocsFormat,fontSizePoints}=await import('../src/docs-format.ts');
const {docsStyleNames,applyDocsStyle,selectedDocsStyle}=await import('../src/docs-styles.ts');
const {createDocsEditor,runDocsCommand,insertDocsTable,insertDocsLink,ensureDocsSession,setDocsChangeHandler,destroyDocsSessions,docsOutline,docsWordCount}=await import('../src/docs-engine.ts');
after(()=>{destroyDocsSessions();dom.window.close()});
function withEditor(html,fn){const editor=createDocsEditor(html);try{fn(editor)}finally{editor.destroy()}}

test('toolbar formatting applies to the selected text and retains semantic marks',()=>withEditor('<p>Hello world</p>',editor=>{
 editor.commands.setTextSelection({from:1,to:6});
 for(const c of ['bold','italic','underline','strikeThrough'])assert.equal(runDocsCommand(editor,c),true);
 assert.equal(editor.getJSON().content[0].content[0].text,'Hello');
 assert.deepEqual(editor.getJSON().content[0].content[0].marks.map(m=>m.type).sort(),['bold','italic','strike','textStyle','underline']);
 assert.equal(editor.getAttributes('textStyle').fontWeight,'700');assert.equal(editor.getAttributes('textStyle').fontStyle,'italic');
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

test('legacy native FONT tags migrate without losing family, colour or relative size intent',()=>withEditor('<p><font face="Arial" color="#e11d48" size="4">Legacy <b>formatting</b></font></p>',editor=>{
 const html=editor.getHTML();assert.doesNotMatch(html,/<font\b/i);assert.match(html,/font-family: Arial/);assert.match(html,/font-size: large/);assert.match(html,/<strong>formatting<\/strong>/);
 const span=editor.getJSON().content[0].content[0];assert.equal(span.marks.find(m=>m.type==='textStyle').attrs.fontFamily,'Arial');assert.equal(span.marks.find(m=>m.type==='textStyle').attrs.fontSize,'large');
 withEditor(html,other=>{assert.equal(other.getJSON().content[0].content[0].marks.find(m=>m.type==='textStyle').attrs.fontSize,'large')});
}));

test('block typography and legacy paragraph alignment survive native reopen',()=>withEditor('<div align="center" style="font-family: Courier New; font-size: 24pt; color: rgb(10,20,30)">Native block</div>',editor=>{
 const node=editor.getJSON().content[0];assert.equal(node.type,'paragraph');assert.equal(node.attrs.textAlign,'center');assert.equal(node.attrs.fontFamily,'Courier New');assert.equal(node.attrs.fontSize,'24pt');
 withEditor(editor.getHTML(),other=>{assert.equal(other.getJSON().content[0].attrs.textAlign,'center');assert.equal(other.getJSON().content[0].attrs.fontSize,'24pt')});
}));

test('new highlight colours replace legacy span background colour instead of being hidden by it',()=>withEditor('<p><span style="background-color: blue">Old highlight</span></p>',editor=>{
 editor.commands.selectAll();runDocsCommand(editor,'hiliteColor','#ff0000');assert.equal(editor.getAttributes('textStyle').backgroundColor??null,null);assert.equal(editor.getAttributes('highlight').color,'#ff0000');assert.doesNotMatch(editor.getHTML(),/background-color:\s*(?:blue|rgb\(0,\s*0,\s*255\))/);
}));

test('font controls report mixed selection and grow each run without flattening its font family or size',()=>withEditor('<p><span style="font-family: Arial; font-size: 12pt; color: red">One</span><span style="font-family: Courier New; font-size: 24pt">Two</span></p>',editor=>{
 editor.commands.selectAll();const before=readDocsFormat(editor);assert.equal(before.fontFamily,null);assert.equal(before.fontSizePt,null);
 runDocsCommand(editor,'growFont');const text=editor.getJSON().content[0].content;
 assert.equal(text[0].marks.find(m=>m.type==='textStyle').attrs.fontSize,'14pt');assert.equal(text[1].marks.find(m=>m.type==='textStyle').attrs.fontSize,'26pt');assert.equal(text[0].marks.find(m=>m.type==='textStyle').attrs.fontFamily,'Arial');assert.equal(text[1].marks.find(m=>m.type==='textStyle').attrs.fontFamily,'Courier New');
 runDocsCommand(editor,'shrinkFont');const restored=editor.getJSON().content[0].content;assert.equal(restored[0].marks.find(m=>m.type==='textStyle').attrs.fontSize,'12pt');assert.equal(restored[1].marks.find(m=>m.type==='textStyle').attrs.fontSize,'24pt');
}));

test('custom font fields and pixel point conversion reflect the selected native formatting',()=>withEditor('<p><span style="font-family: Courier New; font-size: 32px; color: #ff0000">Custom</span></p>',editor=>{
 editor.commands.selectAll();const state=readDocsFormat(editor);assert.equal(state.fontFamily,'Courier New');assert.equal(state.fontSizePt,24);assert.equal(state.color,'#ff0000');assert.equal(fontSizePoints('16px'),12);assert.equal(fontSizePoints('14pt'),14);
}));

test('font size bounds never reverse the requested direction for imported out-of-menu sizes',()=>withEditor('<p><span style="font-size:120pt">Large</span><span style="font-size:6pt">Small</span></p>',editor=>{
 editor.commands.setTextSelection({from:1,to:6});runDocsCommand(editor,'growFont');assert.equal(editor.getAttributes('textStyle').fontSize,'120pt');
 editor.commands.setTextSelection({from:6,to:11});runDocsCommand(editor,'shrinkFont');assert.equal(editor.getAttributes('textStyle').fontSize,'6pt');
}));

test('inline CSS overrides legacy FONT attributes and unsafe handlers stay removed',()=>withEditor('<p><font face="Arial" size="4" color="red" onclick="alert(1)" style="font-family:Inter; font-size:18pt; color:green">Priority</font></p>',editor=>{
 editor.commands.selectAll();const state=readDocsFormat(editor);assert.equal(state.fontFamily,'Inter');assert.equal(state.fontSizePt,18);assert.equal(state.color,'#008000');assert.doesNotMatch(editor.getHTML(),/onclick|<font\b/i);
}));

test('font controls respect inherited paragraph typography inside bold text',()=>withEditor('<p style="font-family:Courier New; font-size:24pt; color:red"><strong>Inherited</strong></p>',editor=>{
 editor.commands.selectAll();const state=readDocsFormat(editor);assert.equal(state.fontFamily,'Courier New');assert.equal(state.fontSizePt,24);assert.equal(state.color,'#ff0000');runDocsCommand(editor,'growFont');assert.equal(editor.getAttributes('textStyle').fontSize,'26pt');assert.equal(readDocsFormat(editor).fontFamily,'Courier New');
}));

test('legacy relative font sizes and clamping retain standard HTML size keywords',()=>{
 for(const [size,expected]of[['+1','large'],['-1','small'],['99','xxx-large'],['0','x-small']])withEditor(`<p><font size="${size}">Native</font></p>`,editor=>{assert.equal(editor.getJSON().content[0].content[0].marks.find(m=>m.type==='textStyle').attrs.fontSize,expected)});
});

test('all seven named styles retain text, inline marks and native style identity',()=>{
 for(const name of docsStyleNames)withEditor('<p><strong>Styled text</strong></p>',editor=>{
  editor.commands.setTextSelection({from:2,to:7});const before=editor.state.selection;
  assert.equal(applyDocsStyle(editor,name),true);assert.equal(editor.getText(),'Styled text');assert.equal(editor.getJSON().content[0].attrs.docStyle,name);assert.equal(selectedDocsStyle(editor),name);assert.equal(editor.state.selection.anchor,before.anchor);assert.equal(editor.state.selection.head,before.head);assert.match(editor.getHTML(),/<strong>Styled text<\/strong>/);
  withEditor(editor.getHTML(),other=>{other.commands.setTextSelection(3);assert.equal(selectedDocsStyle(other),name);assert.equal(other.getJSON().content[0].attrs.docStyle,name);assert.equal(other.getText(),'Styled text')});
 });
});

test('Title and Subtitle remain non-outline styles while Heading 1–3 contribute real levels',()=>withEditor('<p>Document title</p><p>Description</p><p>Section</p>',editor=>{
 editor.commands.setTextSelection(2);applyDocsStyle(editor,'Title');assert.equal(editor.getJSON().content[0].type,'paragraph');assert.equal(docsOutline(editor).length,0);
 const second=editor.state.doc.child(0).nodeSize+1;editor.commands.setTextSelection(second);applyDocsStyle(editor,'Subtitle');assert.equal(docsOutline(editor).length,0);
 const third=editor.state.doc.child(0).nodeSize+editor.state.doc.child(1).nodeSize+1;editor.commands.setTextSelection(third);applyDocsStyle(editor,'Heading 3');assert.deepEqual(docsOutline(editor).map(h=>[h.title,h.level]),[['Section',3]]);
}));

test('mixed styles report no single gallery selection and a batch style changes all selected blocks',()=>withEditor('<h1>First</h1><p>Second</p>',editor=>{
 editor.commands.selectAll();assert.equal(selectedDocsStyle(editor),null);applyDocsStyle(editor,'No Spacing');assert.equal(selectedDocsStyle(editor),'No Spacing');assert.ok(editor.getJSON().content.every(n=>n.attrs.docStyle==='No Spacing'));assert.equal(docsOutline(editor).length,0);
}));

test('style undo/redo restores paragraph type and name without losing selection',()=>withEditor('<p>History</p>',editor=>{
 editor.commands.setTextSelection({from:2,to:5});applyDocsStyle(editor,'Heading 2');assert.equal(selectedDocsStyle(editor),'Heading 2');runDocsCommand(editor,'undo');assert.equal(selectedDocsStyle(editor),'Normal');assert.equal(editor.state.selection.from,2);assert.equal(editor.state.selection.to,5);runDocsCommand(editor,'redo');assert.equal(selectedDocsStyle(editor),'Heading 2');
}));

test('styles inside lists retain list structure and accessible heading semantics',()=>withEditor('<ul><li><p>Item</p></li></ul>',editor=>{
 editor.commands.setTextSelection({from:3,to:7});applyDocsStyle(editor,'Heading 1');assert.equal(editor.getJSON().content[0].type,'bulletList');assert.equal(editor.getJSON().content[0].content[0].content[0].type,'paragraph');assert.equal(selectedDocsStyle(editor),'Heading 1');assert.match(editor.getHTML(),/role="heading"/);assert.match(editor.getHTML(),/aria-level="1"/);assert.equal(docsOutline(editor)[0].title,'Item');
 withEditor(editor.getHTML(),other=>{assert.equal(other.getJSON().content[0].type,'bulletList');assert.equal(docsOutline(other)[0].level,1)});
}));

test('styling one table-cell paragraph preserves other cells and table structure',()=>withEditor('<table><tbody><tr><td><p>One</p></td><td><p>Two</p></td></tr></tbody></table>',editor=>{
 let point;editor.state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='One')point=pos});editor.commands.setTextSelection(point);applyDocsStyle(editor,'Heading 2');const row=editor.getJSON().content[0].content[0];assert.equal(row.content.length,2);assert.equal(row.content[0].content[0].attrs.docStyle,'Heading 2');assert.notEqual(row.content[1].content[0].attrs.docStyle,'Heading 2');
}));

test('normalising a multiline text block preserves line content and caret offset',()=>withEditor('<pre><code>First\nSecond\nThird</code></pre>',editor=>{
 editor.commands.setTextSelection(9);applyDocsStyle(editor,'Normal');assert.deepEqual(editor.getJSON().content.map(n=>n.content?.map(c=>c.text).join('')??''),['First','Second','Third']);assert.equal(editor.state.selection.anchor,10);assert.equal(editor.state.selection.$from.parent.textContent,'Second');
 withEditor(editor.getHTML(),other=>{assert.equal(other.getJSON().content.length,3);assert.equal(other.getJSON().content[1].content[0].text,'Second')});
}));

test('Ctrl+Alt+3 applies the named heading style rather than an anonymous block',()=>withEditor('<p>Shortcut</p>',editor=>{
 editor.commands.setTextSelection(3);editor.view.dom.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'3',code:'Digit3',ctrlKey:true,altKey:true,bubbles:true,cancelable:true}));assert.equal(selectedDocsStyle(editor),'Heading 3');assert.equal(editor.getJSON().content[0].attrs.docStyle,'Heading 3');assert.equal(docsOutline(editor)[0].level,3);
}));

test('unsupported style names cannot mutate the native document',()=>withEditor('<p>Unchanged</p>',editor=>{
 const html=editor.getHTML();assert.equal(applyDocsStyle(editor,'Invented style'),false);assert.equal(editor.getHTML(),html);
}));

test('clear formatting returns named styles to Normal rather than leaving stale gallery metadata',()=>withEditor('<p><strong>Clear style</strong></p>',editor=>{
 editor.commands.selectAll();applyDocsStyle(editor,'Subtitle');runDocsCommand(editor,'clearFormatting');assert.equal(selectedDocsStyle(editor),'Normal');assert.equal(editor.getJSON().content[0].type,'paragraph');assert.doesNotMatch(editor.getHTML(),/<strong>/);
}));

test('existing imported heading levels outside the required gallery remain in the outline',()=>withEditor('<h4>Custom level</h4>',editor=>{
 editor.commands.setTextSelection(3);assert.equal(selectedDocsStyle(editor),null);assert.equal(docsOutline(editor)[0].level,4);assert.equal(docsOutline(editor)[0].title,'Custom level');
}));

const {pasteDocsPayload,selectedClipboardPayload,readDocsClipboard,writeDocsClipboard}=await import('../src/docs-clipboard.ts');
test('rich copy serializes actual selected marks rather than the whole document',()=>withEditor('<p>A <strong>bold</strong> end</p>',e=>{
 e.commands.setTextSelection({from:3,to:7});const p=selectedClipboardPayload(e);assert.equal(p.text,'bold');assert.match(p.html,/<strong>bold<\/strong>/);assert.ok(!p.html.includes(' end'));
}));
test('source paste sanitises active content while preserving typography and supports undo',()=>withEditor('<p>Before</p>',e=>{
 e.commands.selectAll();pasteDocsPayload(e,{html:'<p><span style="color:red;font-family:Arial" onclick="alert(1)">Safe</span><script>alert(1)</script></p>',text:'Safe'},'source');assert.match(e.getHTML(),/color: red/);assert.match(e.getHTML(),/Arial/);assert.doesNotMatch(e.getHTML(),/script|onclick|alert/);e.commands.undo();assert.equal(e.getText(),'Before');
}));
test('merge formatting drops source typography but retains semantic emphasis',()=>withEditor('<p>Target</p>',e=>{
 e.commands.selectAll();pasteDocsPayload(e,{html:'<p data-doc-style="Title" style="text-align:center"><strong><span style="font-family:Arial;color:red">Merged</span></strong></p>',text:'Merged'},'merge');assert.match(e.getHTML(),/<strong>Merged<\/strong>/);assert.doesNotMatch(e.getHTML(),/Arial|red|center|Title/);
}));
test('text-only paste treats angle brackets literally and retains line breaks',()=>withEditor('<p>Target</p>',e=>{
 e.commands.selectAll();pasteDocsPayload(e,{html:'<h1>Ignored</h1>',text:'<b>literal</b>\r\nnext'},'text');assert.equal(e.getText(),'<b>literal</b>\n\nnext');assert.doesNotMatch(e.getHTML(),/<strong>|<h1>/);
}));
test('HTML clipboard read prefers source HTML and retains native saved marks',async()=>{
 const e=createDocsEditor('<p></p>');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{read:async()=>[{types:['text/html','text/plain'],getType:async type=>new Blob([type==='text/html'?'<p><em>Pasted</em></p>':'Pasted'])}]}});
 try{await readDocsClipboard(e,'source');assert.match(e.getHTML(),/<em>Pasted<\/em>/);const reopened=createDocsEditor(e.getHTML());assert.equal(reopened.getHTML(),e.getHTML());reopened.destroy()}finally{e.destroy()}
});
test('denied paste never mutates the document',async()=>{
 const e=createDocsEditor('<p>Retain me</p>');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{read:async()=>{throw Error('denied')}}});
 try{await assert.rejects(readDocsClipboard(e,'source'),/denied/);assert.equal(e.getText(),'Retain me')}finally{e.destroy()}
});
test('asynchronous paste cancels after document edits or selection changes',async()=>{
 const e=createDocsEditor('<p>Original</p>');let resolve;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:()=>new Promise(r=>resolve=r)}});
 try{const pending=readDocsClipboard(e,'text');e.commands.setTextSelection(3);resolve('Lost');await assert.rejects(pending,/selection changed/);assert.equal(e.getText(),'Original')}finally{e.destroy()}
});
test('plain clipboard fallback copies and cuts only after successful write with history',async()=>{
 const e=createDocsEditor('<p>Copy this</p>');let written;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{written=text}}});
 try{e.commands.setTextSelection({from:1,to:5});assert.equal(await writeDocsClipboard(e,true),'text');assert.equal(written,'Copy');assert.equal(e.getText(),' this');e.commands.undo();assert.equal(e.getText(),'Copy this')}finally{e.destroy()}
});
test('failed clipboard writes never delete the selection',async()=>{
 const e=createDocsEditor('<p>Keep this</p>');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}});
 try{e.commands.selectAll();await assert.rejects(writeDocsClipboard(e,true),/denied/);assert.equal(e.getText(),'Keep this')}finally{e.destroy()}
});
test('cut cancels when a delayed permission response outlives the selected range',async()=>{
 const e=createDocsEditor('<p>Keep selection</p>');let resolve;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise(r=>resolve=r)}});
 try{e.commands.selectAll();const pending=writeDocsClipboard(e,true);e.commands.setTextSelection(2);resolve();await assert.rejects(pending,/selection changed/);assert.equal(e.getText(),'Keep selection')}finally{e.destroy()}
});
test('merge formatting uses destination inline typography for pasted runs',()=>withEditor('<p><span style="font-family:Calibri;color:blue">Target</span></p>',e=>{
 e.commands.setTextSelection(3);pasteDocsPayload(e,{html:'<p><strong><span style="font-family:Arial;color:red">New</span></strong></p>',text:'New'},'merge');const inserted=e.getHTML();assert.match(inserted,/Calibri/);assert.match(inserted,/blue/);assert.match(inserted,/<strong>/);assert.doesNotMatch(inserted,/Arial|red/);
}));
test('rich clipboard writes both MIME types before deleting and can be reopened',async()=>{
 const e=createDocsEditor('<p><strong>Rich</strong></p>');let values;
 globalThis.ClipboardItem=class{constructor(data){this.data=data}};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{write:async items=>{values=items[0].data}}});
 try{e.commands.selectAll();assert.equal(await writeDocsClipboard(e,true),'rich');assert.equal(await values['text/plain'].text(),'Rich');const html=await values['text/html'].text();assert.match(html,/<strong>Rich<\/strong>/);assert.equal(e.getText(),'');const reopened=createDocsEditor(html);assert.equal(reopened.getText(),'Rich');assert.match(reopened.getHTML(),/<strong>/);reopened.destroy()}finally{delete globalThis.ClipboardItem;e.destroy()}
});
test('cut cannot remove an image when only plain-text clipboard is supported',async()=>{
 const e=createDocsEditor('<p>Before</p><img src="data:image/png;base64,abc" alt="Keep image">');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}});
 try{let imagePos;e.state.doc.descendants((node,pos)=>{if(node.type.name==='image')imagePos=pos});e.commands.setNodeSelection(imagePos);await assert.rejects(writeDocsClipboard(e,true),/unavailable/);assert.match(e.getHTML(),/Keep image/)}finally{e.destroy()}
});
test('text-only paste extracts safe text from HTML-only clipboard providers',()=>withEditor('<p></p>',e=>{
 pasteDocsPayload(e,{html:'<p><strong>One</strong></p><p>Two<script>bad()</script></p>',text:''},'text');assert.equal(e.getText(),'One\n\nTwo');assert.doesNotMatch(e.getHTML(),/strong|bad/);
}));

const {captureDocsPaint,applyDocsPaint}=await import('../src/docs-painter.ts');
test('Format Painter copies selected run formatting and paragraph layout without copying text or links',()=>withEditor('<p style="text-align:center"><a href="https://source.test"><strong><span style="color:red;font-family:Arial">Source</span></strong></a></p><p><a href="https://target.test"><em>Target</em></a></p>',e=>{
 e.commands.setTextSelection({from:1,to:7});const paint=captureDocsPaint(e);const before=e.getText();e.commands.setTextSelection({from:9,to:15});assert.equal(applyDocsPaint(e,paint),true);assert.equal(e.getText(),before);const target=e.getJSON().content[1];assert.equal(target.attrs.textAlign,'center');assert.ok(target.content[0].marks.some(mark=>mark.type==='bold'));assert.ok(!target.content[0].marks.some(mark=>mark.type==='italic'));assert.ok(target.content[0].marks.some(mark=>mark.type==='link'&&mark.attrs.href==='https://target.test'));assert.equal(e.state.selection.from,9);assert.equal(e.state.selection.to,15);
}));
test('unformatted source clears target direct formatting but leaves neighbouring text unchanged',()=>withEditor('<p>Plain</p><p><strong>First Last</strong></p>',e=>{
 e.commands.setTextSelection(2);const paint=captureDocsPaint(e);e.commands.setTextSelection({from:8,to:13});applyDocsPaint(e,paint);assert.equal(e.getJSON().content[1].content[0].text,'First');assert.ok(!e.getJSON().content[1].content[0].marks);assert.match(e.getHTML(),/<strong> Last<\/strong>/);
}));
test('heading painter preserves named style through save/reopen and correct outline',()=>withEditor('<h2 data-doc-style="Heading 2">Source</h2><p>Target</p>',e=>{
 e.commands.setTextSelection(3);const paint=captureDocsPaint(e);e.commands.setTextSelection({from:9,to:15});applyDocsPaint(e,paint);assert.equal(docsOutline(e)[1].level,2);const reopened=createDocsEditor(e.getHTML());assert.equal(reopened.getJSON().content[1].attrs.docStyle,'Heading 2');assert.equal(reopened.getText(),e.getText());reopened.destroy();
}));
test('painter applies in a table cell without modifying its neighbours',()=>withEditor('<p><em>Source</em></p><table><tr><td><p>First</p></td><td><p>Second</p></td></tr></table>',e=>{
 e.commands.setTextSelection(2);const paint=captureDocsPaint(e);let first;e.state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='First')first=pos});e.commands.setTextSelection({from:first,to:first+5});applyDocsPaint(e,paint);assert.match(e.getHTML(),/<em>First<\/em>/);assert.doesNotMatch(e.getHTML(),/<em>Second/);assert.equal(e.getJSON().content[1].type,'table');
}));
test('painter in a list keeps schema-required paragraphs and accessible named heading semantics',()=>withEditor('<h3>Source</h3><ul><li><p>Target</p></li></ul>',e=>{
 e.commands.setTextSelection(2);const paint=captureDocsPaint(e);let target;e.state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='Target')target=pos});e.commands.setTextSelection({from:target,to:target+6});applyDocsPaint(e,paint);assert.match(e.getHTML(),/<ul><li><p[^>]*aria-level="3"/);assert.equal(docsOutline(e)[1].level,3);
}));
test('painter capture uses the first selected text run for a mixed source',()=>withEditor('<p><strong>Bold</strong><em>Italic</em></p>',e=>{
 e.commands.setTextSelection({from:1,to:11});const paint=captureDocsPaint(e);assert.deepEqual(paint.marks.map(mark=>mark.type.name),['bold']);
}));
test('painter undo and redo restore target text formatting and paragraph style',()=>withEditor('<h1>Source</h1><p><em>Target</em></p>',e=>{
 e.commands.setTextSelection(3);const paint=captureDocsPaint(e);const before=e.getHTML();e.commands.setTextSelection({from:9,to:15});applyDocsPaint(e,paint);const painted=e.getHTML();e.commands.undo();assert.equal(e.getHTML(),before);e.commands.redo();assert.equal(e.getHTML(),painted);
}));
test('painter can set typing marks at a collapsed target without modifying existing text',()=>withEditor('<p><strong>Source</strong></p><p>Target</p>',e=>{
 e.commands.setTextSelection(3);const paint=captureDocsPaint(e);e.commands.setTextSelection(11);applyDocsPaint(e,paint);assert.equal(e.getText(),'Source\n\nTarget');assert.ok(e.state.storedMarks.some(mark=>mark.type.name==='bold'));e.commands.insertContent('X');assert.match(e.getHTML(),/<strong>X<\/strong>/);
}));
test('unsupported source and read-only target cannot mutate document formatting',()=>withEditor('<pre><code>Code</code></pre><p>Target</p>',e=>{
 e.commands.setTextSelection(2);assert.equal(captureDocsPaint(e),null);e.commands.setTextSelection(8);const paint=captureDocsPaint(e);const before=e.getHTML();e.setEditable(false);assert.equal(applyDocsPaint(e,paint),false);assert.equal(e.getHTML(),before);
}));
test('successive painted targets have independent undo steps',()=>withEditor('<p><strong>Source</strong></p><p>First</p><p>Second</p>',e=>{
 e.commands.setTextSelection(3);const paint=captureDocsPaint(e);e.commands.setTextSelection({from:9,to:14});applyDocsPaint(e,paint);const first=e.getHTML();e.commands.setTextSelection({from:16,to:22});applyDocsPaint(e,paint);assert.match(e.getHTML(),/<strong>Second<\/strong>/);e.commands.undo();assert.equal(e.getHTML(),first);e.commands.undo();assert.doesNotMatch(e.getHTML(),/<strong>First<\/strong>/);
}));

const {spacingPoints,readDocsSpacing,setDocsSpacing,setDocsSpacingBatch}=await import('../src/docs-spacing.ts');
test('paragraph spacing changes selected blocks while preserving text, marks and selection',()=>withEditor('<p><strong>First</strong></p><p>Second</p>',e=>{
 e.commands.setTextSelection({from:2,to:5});const text=e.getText();assert.equal(setDocsSpacingBatch(e,{lineHeight:'1.5',spacingBefore:6,spacingAfter:12}),true);assert.equal(e.getText(),text);assert.match(e.getHTML(),/<strong>First<\/strong>/);assert.equal(e.getJSON().content[0].attrs.lineHeight,'1.5');assert.equal(e.getJSON().content[0].attrs.spacingBefore,6);assert.equal(e.getJSON().content[1].attrs.spacingBefore,null);assert.equal(e.state.selection.from,2);assert.equal(e.state.selection.to,5);
}));
test('mixed paragraph values are reported and whole-selection changes make them uniform',()=>withEditor('<p style="line-height:1.5;margin-top:6pt">First</p><p style="line-height:2;margin-top:12pt">Second</p>',e=>{
 e.commands.selectAll();assert.equal(readDocsSpacing(e).lineHeight,null);assert.equal(readDocsSpacing(e).before,null);setDocsSpacing(e,'lineHeight','3');assert.equal(readDocsSpacing(e).lineHeight,'3');assert.equal(e.getJSON().content[1].attrs.lineHeight,'3');
}));
test('native paragraph margins and line heights survive save/reopen with pixel conversion',()=>withEditor('<h2 style="margin-top:8px;margin-bottom:12pt;line-height:2">Heading</h2>',e=>{
 assert.equal(e.getJSON().content[0].attrs.spacingBefore,6);assert.equal(e.getJSON().content[0].attrs.spacingAfter,12);const reopened=createDocsEditor(e.getHTML());assert.deepEqual(reopened.getJSON(),e.getJSON());reopened.destroy();
}));
test('line spacing clears conflicting inline line heights without losing other typography',()=>withEditor('<p><span style="font-family:Arial;color:red;line-height:3">First</span> other</p>',e=>{
 e.commands.setTextSelection(3);setDocsSpacing(e,'lineHeight','1.5');assert.match(e.getHTML(),/line-height: 1.5/);assert.doesNotMatch(e.getHTML(),/line-height: 3/);assert.match(e.getHTML(),/Arial/);assert.match(e.getHTML(),/color: red/);
}));
test('paragraph spacing batch and reset each undo atomically',()=>withEditor('<p>First</p>',e=>{
 const original=e.getHTML();e.commands.setTextSelection(2);setDocsSpacingBatch(e,{lineHeight:'2',spacingBefore:3,spacingAfter:5});const changed=e.getHTML();e.commands.undo();assert.equal(e.getHTML(),original);e.commands.redo();assert.equal(e.getHTML(),changed);setDocsSpacingBatch(e,{lineHeight:null,spacingBefore:null,spacingAfter:null});assert.equal(e.getHTML(),original);e.commands.undo();assert.equal(e.getHTML(),changed);
}));
test('invalid spacing is rejected without partial mutation',()=>withEditor('<p>Safe</p>',e=>{
 const original=e.getHTML();for(const value of [-1,601,NaN,Infinity,'','   ','invalid'])assert.equal(setDocsSpacingBatch(e,{spacingBefore:6,spacingAfter:value}),false);for(const value of [0,.49,11,'bad'])assert.equal(setDocsSpacing(e,'lineHeight',value),false);assert.equal(e.getHTML(),original);assert.equal(spacingPoints('1.2.3pt'),null);assert.equal(spacingPoints('-2pt'),null);assert.equal(spacingPoints('2em'),null);
}));
test('table-cell and list paragraph spacing preserve container structure',()=>withEditor('<ul><li><p>List</p></li></ul><table><tr><td><p>Cell</p></td><td><p>Other</p></td></tr></table>',e=>{
 let list,cell;e.state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='List')list=pos;if(node.isText&&node.text==='Cell')cell=pos});e.commands.setTextSelection(list);setDocsSpacing(e,'spacingAfter',9);e.commands.setTextSelection(cell);setDocsSpacing(e,'spacingBefore',4);assert.match(e.getHTML(),/<ul><li><p style="margin-bottom: 9pt/);const table=e.getJSON().content[1];assert.equal(table.content[0].content[0].content[0].attrs.spacingBefore,4);assert.equal(table.content[0].content[1].content[0].attrs.spacingBefore,null);
}));
test('Format Painter includes persisted paragraph spacing',()=>withEditor('<p style="line-height:2;margin-top:4pt;margin-bottom:8pt">Source</p><p>Target</p>',e=>{
 e.commands.setTextSelection(3);const paint=captureDocsPaint(e);e.commands.setTextSelection(11);applyDocsPaint(e,paint);assert.equal(e.getJSON().content[1].attrs.spacingBefore,4);assert.equal(e.getJSON().content[1].attrs.spacingAfter,8);assert.equal(e.getJSON().content[1].attrs.lineHeight,'2');
}));
test('clear formatting restores paragraph style defaults including spacing',()=>withEditor('<p style="line-height:2;margin-top:6pt;margin-bottom:8pt">Text</p>',e=>{
 e.commands.setTextSelection(2);runDocsCommand(e,'clearFormatting');assert.equal(e.getJSON().content[0].attrs.spacingBefore,null);assert.equal(e.getJSON().content[0].attrs.spacingAfter,null);assert.equal(e.getJSON().content[0].attrs.lineHeight,null);
}));
test('unsupported blocks and read-only documents cannot accept spacing edits',()=>withEditor('<pre><code>Code</code></pre><p>Target</p>',e=>{
 e.commands.setTextSelection(2);assert.equal(readDocsSpacing(e).enabled,false);assert.equal(setDocsSpacing(e,'spacingAfter',4),false);e.commands.setTextSelection(8);e.setEditable(false);assert.equal(setDocsSpacing(e,'spacingAfter',4),false);
}));

const {findDocsMatches,replaceDocsText,updateDocsSearch,selectDocsMatch}=await import('../src/docs-search.ts');
test('literal search finds text across formatting runs without changing saved content',()=>withEditor('<p>hel<strong>lo</strong> hello. a+b aab</p>',e=>{
 const html=e.getHTML();const matches=findDocsMatches(e,'hello');assert.equal(matches.length,2);assert.equal(matches[0].from,1);assert.equal(matches[0].to,6);assert.equal(findDocsMatches(e,'a+b').length,1);updateDocsSearch(e,'hello');assert.ok(e.view.dom.querySelectorAll('.docs-search-match').length>=2);assert.equal(e.getHTML(),html);updateDocsSearch(e,'');assert.equal(e.view.dom.querySelectorAll('.docs-search-match').length,0);
}));
test('case and Unicode whole-word filters respect real word boundaries and offsets',()=>withEditor('<p>Cat cat scatter cat_1 café cafés 𐐀cat</p>',e=>{
 assert.equal(findDocsMatches(e,'cat').length,5);assert.equal(findDocsMatches(e,'Cat',{matchCase:true}).length,1);assert.equal(findDocsMatches(e,'cat',{wholeWord:true}).length,2);assert.equal(findDocsMatches(e,'café',{wholeWord:true}).length,1);
}));
test('search does not join separate paragraphs or cross inline hard breaks',()=>withEditor('<p>one</p><p>two<br>three</p>',e=>{
 assert.equal(findDocsMatches(e,'onetwo').length,0);assert.equal(findDocsMatches(e,'twothree').length,0);assert.equal(findDocsMatches(e,'three').length,1);assert.equal(findDocsMatches(e,'').length,0);
}));
test('replace all uses original matches once and retains first-character marks and paragraph styles',()=>withEditor('<h2 data-doc-style="Heading 2"><strong>cat</strong> cat</h2>',e=>{
 const original=e.getHTML();assert.equal(replaceDocsText(e,'cat','catcat'),2);assert.equal(e.getText(),'catcat catcat');assert.match(e.getHTML(),/<strong>catcat<\/strong>/);assert.equal(e.getJSON().content[0].attrs.docStyle,'Heading 2');e.commands.undo();assert.equal(e.getHTML(),original);e.commands.redo();assert.equal(e.getText(),'catcat catcat');
}));
test('replace one changes only its selected occurrence and rejects stale ranges',()=>withEditor('<p>one one one</p>',e=>{
 const matches=findDocsMatches(e,'one');selectDocsMatch(e,matches[1]);assert.equal(e.state.selection.from,matches[1].from);assert.equal(replaceDocsText(e,'one','longer',{},matches[1]),1);assert.equal(e.getText(),'one longer one');assert.equal(replaceDocsText(e,'one','X',{},matches[2]),0);
}));
test('literal replacement never interprets HTML and empty replacement deletes matches',()=>withEditor('<p>a a</p>',e=>{
 replaceDocsText(e,'a','<b>$&</b>');assert.equal(e.getText(),'<b>$&</b> <b>$&</b>');assert.doesNotMatch(e.getHTML(),/<strong>/);replaceDocsText(e,'<b>$&</b>','');assert.equal(e.getText(),' ');
}));
test('search and replace works independently in table cells and retains links',()=>withEditor('<table><tr><td><p><a href="https://example.test">word</a></p></td><td><p>word</p></td></tr></table>',e=>{
 assert.equal(findDocsMatches(e,'word').length,2);assert.equal(replaceDocsText(e,'word','text'),2);assert.match(e.getHTML(),/href="https:\/\/example.test"/);assert.equal(e.getJSON().content[0].type,'table');const reopened=createDocsEditor(e.getHTML());assert.equal(reopened.getHTML(),e.getHTML());reopened.destroy();
}));
test('search highlights track later edits without polluting native exports or undo history',()=>withEditor('<p>word</p>',e=>{
 updateDocsSearch(e,'word');e.commands.setTextSelection(5);e.commands.insertContent(' word');assert.equal(findDocsMatches(e,'word').length,2);assert.doesNotMatch(e.getHTML(),/docs-search-match/);e.commands.undo();assert.equal(e.getText(),'word');
}));
test('read-only replacement and missing queries do not mutate a document',()=>withEditor('<p>word</p>',e=>{
 assert.equal(replaceDocsText(e,'','text'),0);e.setEditable(false);assert.equal(replaceDocsText(e,'word','text'),0);assert.equal(e.getText(),'word');
}));
test('multiline replacements preserve paragraph structure using hard breaks',()=>withEditor('<p>word</p>',e=>{
 replaceDocsText(e,'word','one\ntwo');assert.match(e.getHTML(),/one<br>two/);assert.equal(e.getJSON().content.length,1);
}));
test('whole-word boundaries include combining Unicode marks',()=>withEditor('<p>café cafe</p>',e=>{
 assert.equal(findDocsMatches(e,'cafe',{wholeWord:true}).length,1);assert.equal(findDocsMatches(e,'café',{wholeWord:true}).length,1);
}));

const {changeDocsCase,canChangeDocsCase}=await import('../src/docs-case.ts');
test('uppercase preserves marked runs and expands Unicode without collapsing selection',()=>withEditor('<p><strong>Straße</strong> <em>ﬃ</em></p>',e=>{
 e.commands.setTextSelection({from:1,to:9});assert.equal(changeDocsCase(e,'upper'),true);assert.equal(e.getText(),'STRASSE FFI');assert.match(e.getHTML(),/<strong>STRASSE<\/strong>/);assert.match(e.getHTML(),/<em>FFI<\/em>/);assert.equal(e.state.selection.from,1);assert.equal(e.state.selection.to,12);
}));
test('lowercase respects contextual final sigma across formatting boundaries',()=>withEditor('<p><strong>Ο</strong><em>Σ</em> İ</p>',e=>{
 e.commands.selectAll();changeDocsCase(e,'lower');assert.equal(e.getText(),'ος i̇');assert.match(e.getHTML(),/<em>ς<\/em>/);
}));
test('sentence case carries punctuation state across text runs',()=>withEditor('<p>hELLO <strong>WORLD. nEXT</strong> SENTENCE! tHIRD?</p>',e=>{
 e.commands.selectAll();changeDocsCase(e,'sentence');assert.equal(e.getText(),'Hello world. Next sentence! Third?');assert.match(e.getHTML(),/<strong>world. Next<\/strong>/);
}));
test('word capitalization keeps apostrophes inside words and treats hyphens as boundaries',()=>withEditor("<p>dON'T STOP. state-of-the-art café</p>",e=>{
 e.commands.selectAll();changeDocsCase(e,'title');assert.equal(e.getText(),"Don't Stop. State-Of-The-Art Café");
}));
test('toggle case changes each cased character and leaves punctuation and numbers intact',()=>withEditor('<p>AbC ß İ 123!</p>',e=>{
 e.commands.selectAll();changeDocsCase(e,'toggle');assert.equal(e.getText(),'aBc SS i̇ 123!');
}));
test('case changes preserve heading, link and table structure through native reopen',()=>withEditor('<h2 data-doc-style="Heading 2"><a href="https://example.test">Head</a></h2><table><tr><td><p>Cell</p></td></tr></table>',e=>{
 e.commands.selectAll();changeDocsCase(e,'upper');assert.match(e.getHTML(),/href="https:\/\/example.test"/);assert.equal(e.getJSON().content[0].attrs.docStyle,'Heading 2');assert.equal(e.getJSON().content[1].type,'table');assert.ok(e.getText().includes('CELL'));const reopened=createDocsEditor(e.getHTML());assert.equal(reopened.getHTML(),e.getHTML());reopened.destroy();
}));
test('case transformation affects only selected characters and retains backward selection',()=>withEditor('<p>ab straße cd</p>',e=>{
 e.commands.setTextSelection({from:10,to:4});changeDocsCase(e,'upper');assert.equal(e.getText(),'ab STRASSE cd');assert.ok(e.state.selection.anchor>e.state.selection.head);assert.equal(e.state.selection.from,4);assert.equal(e.state.selection.to,11);
}));
test('each case operation is independently undoable and redoable',()=>withEditor('<p>MiXeD</p>',e=>{
 e.commands.selectAll();const original=e.getHTML();changeDocsCase(e,'upper');const upper=e.getHTML();changeDocsCase(e,'lower');assert.equal(e.getText(),'mixed');e.commands.undo();assert.equal(e.getHTML(),upper);e.commands.undo();assert.equal(e.getHTML(),original);e.commands.redo();assert.equal(e.getHTML(),upper);
}));
test('collapsed selections, read-only documents and invalid modes cannot change text',()=>withEditor('<p>Text</p>',e=>{
 e.commands.setTextSelection(2);assert.equal(canChangeDocsCase(e),false);assert.equal(changeDocsCase(e,'upper'),false);e.commands.selectAll();assert.equal(changeDocsCase(e,'invalid'),false);e.setEditable(false);assert.equal(changeDocsCase(e,'upper'),false);assert.equal(e.getText(),'Text');
}));
test('case context restarts after paragraph boundaries and hard breaks',()=>withEditor('<p>hELLO<br>wORLD</p><p>sECOND</p>',e=>{
 e.commands.selectAll();changeDocsCase(e,'sentence');assert.equal(e.getHTML(),'<p>Hello<br>World</p><p>Second</p>');
}));
test('typing after case conversion undoes separately from the conversion',()=>withEditor('<p>Mixed</p>',e=>{
 e.commands.selectAll();changeDocsCase(e,'upper');e.commands.insertContent('replacement');e.commands.undo();assert.equal(e.getText(),'MIXED');e.commands.undo();assert.equal(e.getText(),'Mixed');
}));

for(const [name,operate]of [
 ['named style',e=>applyDocsStyle(e,'Heading 2')],
 ['spacing',e=>setDocsSpacing(e,'spacingAfter',8)],
 ['Format Painter',e=>applyDocsPaint(e,{block:'paragraph',attrs:{},marks:[e.schema.marks.bold.create()]})],
 ['Replace All',e=>replaceDocsText(e,'Text','Changed')],
 ['source paste',e=>pasteDocsPayload(e,{html:'<p>Paste</p>',text:'Paste'},'source')],
 ['plain paste',e=>pasteDocsPayload(e,{text:'Paste'},'text')],
])test(name+' isolates adjacent typing in history',()=>withEditor('<p>Text</p>',e=>{
 e.commands.setTextSelection(5);e.commands.insertContent(' before');e.commands.setTextSelection({from:1,to:e.state.doc.content.size-1});const original=e.getHTML();operate(e);const operated=e.getHTML();assert.notEqual(operated,original);e.commands.selectAll();e.commands.insertContent('typed');e.commands.undo();assert.equal(e.getHTML(),operated);e.commands.undo();assert.equal(e.getHTML(),original);e.commands.undo();assert.equal(e.getHTML(),'<p>Text</p>');
}));
test('cut isolates its history from subsequent typing',async()=>{
 const e=createDocsEditor('<p>Text</p>');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}});
 try{e.commands.selectAll();await writeDocsClipboard(e,true);e.commands.insertContent('typed');e.commands.undo();assert.equal(e.getText(),'');e.commands.undo();assert.equal(e.getText(),'Text')}finally{e.destroy()}
});

const {selectDocsContent,canSelectDocs}=await import('../src/docs-selection.ts');
test('Select All includes text, images and tables without altering native saved content',()=>withEditor('<p>Text</p><img src="data:image/png;base64,abc"><table><tr><td><p>Cell</p></td></tr></table>',e=>{
 const html=e.getHTML();selectDocsContent(e,'all');assert.equal(e.state.selection.from,0);assert.equal(e.state.selection.to,e.state.doc.content.size);assert.equal(e.getHTML(),html);
}));
test('paragraph selection stays inside the current table-cell paragraph',()=>withEditor('<table><tr><td><p>First</p><p>Second</p></td><td><p>Other</p></td></tr></table>',e=>{
 let position;e.state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='Second')position=pos});e.commands.setTextSelection(position+2);selectDocsContent(e,'paragraph');assert.equal(e.state.doc.textBetween(e.state.selection.from,e.state.selection.to),'Second');
}));
test('current table selection selects real cells including merged-cell maps',()=>withEditor('<table><tr><td colspan="2"><p>Merged</p></td></tr><tr><td><p>A</p></td><td><p>B</p></td></tr></table>',e=>{
 let position;e.state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='A')position=pos});e.commands.setTextSelection(position);assert.equal(canSelectDocs(e,'table'),true);selectDocsContent(e,'table');assert.equal(e.state.selection.constructor.name,'CellSelection');let count=0;e.state.selection.forEachCell(()=>count++);assert.equal(count,3);
}));
test('clear selection collapses to a valid caret without deleting text or affecting undo',()=>withEditor('<p>Text</p>',e=>{
 e.commands.setTextSelection(5);e.commands.insertContent(' changed');const html=e.getHTML();selectDocsContent(e,'all');selectDocsContent(e,'clear');assert.equal(e.state.selection.empty,true);assert.equal(e.getHTML(),html);e.commands.undo();assert.equal(e.getText(),'Text');
}));
test('selection actions remain available in read-only documents while unsupported choices are rejected',()=>withEditor('<p>Text</p><img src="data:image/png;base64,abc">',e=>{
 e.setEditable(false);assert.equal(selectDocsContent(e,'all'),true);assert.equal(selectDocsContent(e,'table'),false);assert.equal(selectDocsContent(e,'invalid'),false);let image;e.state.doc.descendants((node,pos)=>{if(node.type.name==='image')image=pos});e.commands.setNodeSelection(image);assert.equal(canSelectDocs(e,'paragraph'),false);
}));
test('search and selection metadata cannot append paragraphs to a table-ending import',()=>withEditor('<table><tr><td><p>Cell</p></td></tr></table>',e=>{
 const html=e.getHTML();updateDocsSearch(e,'Cell');selectDocsMatch(e,findDocsMatches(e,'Cell')[0]);selectDocsContent(e,'all');selectDocsContent(e,'clear');assert.equal(e.getHTML(),html);
}));
test('real table editing adds a trailing caret paragraph but undo restores the exact original import',()=>withEditor('<table><tr><td><p>Cell</p></td></tr></table>',e=>{
 const html=e.getHTML();let position;e.state.doc.descendants((node,pos)=>{if(node.isText)position=pos});e.commands.setTextSelection(position);e.commands.insertContent('X');assert.equal(e.state.doc.lastChild.type.name,'paragraph');e.commands.undo();assert.equal(e.getHTML(),html);e.commands.redo();assert.equal(e.state.doc.lastChild.type.name,'paragraph');assert.ok(e.getText().includes('XCell'));
}));

const {readDocsShading,setDocsShading}=await import('../src/docs-shading.ts');
test('paragraph shading affects whole selected blocks without changing marks or text',()=>withEditor('<p><strong>First</strong></p><p>Second</p>',e=>{
 const untouched=e.getJSON().content[1];e.commands.setTextSelection({from:2,to:4});setDocsShading(e,'#fff2cc');assert.equal(e.getText(),'First\n\nSecond');assert.match(e.getHTML(),/<strong>First<\/strong>/);assert.equal(e.getJSON().content[0].attrs.backgroundColor,'rgb(255, 242, 204)');assert.deepEqual(e.getJSON().content[1],untouched);assert.equal(e.state.selection.from,2);assert.equal(e.state.selection.to,4);
}));
test('mixed shading reports a mixed value and native save/reopen preserves block colour',()=>withEditor('<h2 style="background-color:red">Heading</h2><p style="background-color:blue">Body</p>',e=>{
 e.commands.selectAll();assert.equal(readDocsShading(e).colour,undefined);setDocsShading(e,'lightblue');assert.equal(readDocsShading(e).colour,'lightblue');const reopened=createDocsEditor(e.getHTML());assert.equal(reopened.getHTML(),e.getHTML());reopened.destroy();
}));
test('paragraph shading and inline highlights remain independent',()=>withEditor('<p><mark data-color="#ffff00" style="background-color:#ffff00">Marked</mark> Plain</p>',e=>{
 e.commands.setTextSelection(3);setDocsShading(e,'blue');assert.match(e.getHTML(),/<mark[^>]*background-color: rgb\(255, 255, 0\)/);setDocsShading(e,null);assert.equal(e.getJSON().content[0].attrs.backgroundColor,null);assert.match(e.getHTML(),/<mark/);
}));
test('shading changes isolate adjacent typing in undo history',()=>withEditor('<p>Text</p>',e=>{
 e.commands.setTextSelection(5);e.commands.insertContent(' before');const before=e.getHTML();setDocsShading(e,'red');const shaded=e.getHTML();e.commands.selectAll();e.commands.insertContent('typed');e.commands.undo();assert.equal(e.getHTML(),shaded);e.commands.undo();assert.equal(e.getHTML(),before);e.commands.undo();assert.equal(e.getText(),'Text');
}));
test('shading preserves table structure and applies only to the current cell paragraph',()=>withEditor('<table><tr><td><p>A</p></td><td><p>B</p></td></tr></table>',e=>{
 let position;e.state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='A')position=pos});const untouched=e.getJSON().content[0].content[0].content[1];e.commands.setTextSelection(position);setDocsShading(e,'red');const row=e.getJSON().content[0].content[0];assert.equal(row.content[0].content[0].attrs.backgroundColor,'red');assert.deepEqual(row.content[1],untouched);
}));
test('invalid colour, unsupported blocks and read-only documents cannot mutate shading',()=>withEditor('<p>Text</p><pre><code>Code</code></pre>',e=>{
 e.commands.setTextSelection(2);const html=e.getHTML();for(const colour of ['notacolour','url(javascript:bad)','inherit','var(--missing)',''])assert.equal(setDocsShading(e,colour),false);assert.equal(e.getHTML(),html);e.setEditable(false);assert.equal(setDocsShading(e,'red'),false);e.setEditable(true);e.commands.setTextSelection(8);assert.equal(readDocsShading(e).enabled,false);assert.equal(setDocsShading(e,'red'),false);
}));
test('Format Painter and Clear Formatting include paragraph shading',()=>withEditor('<p style="background-color:red">Source</p><p style="background-color:blue">Target</p>',e=>{
 e.commands.setTextSelection(3);const paint=captureDocsPaint(e);e.commands.setTextSelection(11);applyDocsPaint(e,paint);assert.equal(e.getJSON().content[1].attrs.backgroundColor,'red');runDocsCommand(e,'clearFormatting');assert.equal(e.getJSON().content[1].attrs.backgroundColor,null);
}));

const {readDocsBorders,setDocsBorders}=await import('../src/docs-borders.ts');
test('borders apply selected edges while preserving text, marks, selection and other edges',()=>withEditor('<p style="border-top:2pt dashed red"><strong>First</strong></p><p>Second</p>',e=>{
 const untouched=e.getJSON().content[1];e.commands.setTextSelection({from:2,to:4});setDocsBorders(e,'bottom',1,'solid','blue');assert.match(e.getHTML(),/border-top: 2pt dashed red/);assert.match(e.getHTML(),/border-bottom: 1pt solid blue/);assert.match(e.getHTML(),/<strong>First<\/strong>/);assert.deepEqual(e.getJSON().content[1],untouched);assert.equal(e.state.selection.from,2);assert.equal(e.state.selection.to,4);
}));
test('all and no borders persist through native reopen and undo independently',()=>withEditor('<p>Text</p>',e=>{
 e.commands.setTextSelection(2);const original=e.getHTML();setDocsBorders(e,'all',2,'double','#123456');assert.equal(readDocsBorders(e).summary,'top, right, bottom, left');const bordered=e.getHTML();const reopened=createDocsEditor(bordered);assert.equal(reopened.getHTML(),bordered);reopened.destroy();setDocsBorders(e,'none');assert.equal(e.getHTML(),original);e.commands.undo();assert.equal(e.getHTML(),bordered);e.commands.undo();assert.equal(e.getHTML(),original);
}));
test('mixed border selections can apply a common edge without overwriting existing edges',()=>withEditor('<p style="border-top:1pt solid red">A</p><p style="border-bottom:1pt solid blue">B</p>',e=>{
 e.commands.selectAll();assert.equal(readDocsBorders(e).summary,'Mixed');setDocsBorders(e,'left');assert.equal(e.getJSON().content[0].attrs.borderTop,'1pt solid red');assert.equal(e.getJSON().content[1].attrs.borderBottom,'1pt solid blue');assert.ok(e.getJSON().content.every(node=>node.attrs.borderLeft));
}));
test('border history is isolated from adjacent typing',()=>withEditor('<p>Text</p>',e=>{
 e.commands.setTextSelection(5);e.commands.insertContent(' before');const before=e.getHTML();setDocsBorders(e,'all');const bordered=e.getHTML();e.commands.selectAll();e.commands.insertContent('typed');e.commands.undo();assert.equal(e.getHTML(),bordered);e.commands.undo();assert.equal(e.getHTML(),before);e.commands.undo();assert.equal(e.getText(),'Text');
}));
test('paragraph borders inside table cells retain table geometry and unselected neighbours',()=>withEditor('<table><tr><td><p>A</p></td><td><p>B</p></td></tr></table>',e=>{
 let position;e.state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='A')position=pos});const other=e.getJSON().content[0].content[0].content[1];e.commands.setTextSelection(position);setDocsBorders(e,'all');assert.deepEqual(e.getJSON().content[0].content[0].content[1],other);assert.equal(e.getJSON().content[0].type,'table');assert.ok(e.getJSON().content[0].content[0].content[0].content[0].attrs.borderLeft);
}));
test('Format Painter copies borders and Clear Formatting removes them',()=>withEditor('<p style="border:1pt solid red">Source</p><p>Target</p>',e=>{
 e.commands.setTextSelection(3);const paint=captureDocsPaint(e);e.commands.setTextSelection(11);applyDocsPaint(e,paint);assert.ok(e.getJSON().content[1].attrs.borderTop);runDocsCommand(e,'clearFormatting');assert.equal(e.getJSON().content[1].attrs.borderTop,null);
}));
test('invalid settings, code blocks and read-only documents cannot mutate borders',()=>withEditor('<p>Text</p><pre><code>Code</code></pre>',e=>{
 e.commands.setTextSelection(2);const html=e.getHTML();for(const args of [['all',0],['all',13],['all',NaN],['all',1,'invalid'],['all',1,'solid','badcolour'],['invalid']])assert.equal(setDocsBorders(e,...args),false);assert.equal(e.getHTML(),html);e.setEditable(false);assert.equal(setDocsBorders(e,'all'),false);e.setEditable(true);e.commands.setTextSelection(8);assert.equal(setDocsBorders(e,'all'),false);
}));

const awaitImportFs=await import('node:fs');
const {exportDocsDocx}=await import('../src/docs-docx.ts');
const {unzipSync,strFromU8}=await import('fflate');
const wordNamespace='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function docxParts(e){return Object.fromEntries(Object.entries(unzipSync(exportDocsDocx(e))).map(([name,value])=>[name,strFromU8(value)]))}
function wordXml(xml){const parsed=new DOMParser().parseFromString(xml,'application/xml');assert.equal(parsed.getElementsByTagName('parsererror').length,0);return parsed}
function wordElements(xml,name){return [...wordXml(xml).getElementsByTagNameNS(wordNamespace,name)]}
test('DOCX export creates an actual OOXML ZIP with valid required relationships and escaped text',()=>withEditor('<h1>Title</h1><p>A &amp; B &lt; C</p>',e=>{
 const bytes=exportDocsDocx(e);assert.deepEqual([...bytes.slice(0,4)],[80,75,3,4]);const parts=docxParts(e);for(const path of ['[Content_Types].xml','_rels/.rels','word/document.xml','word/styles.xml','word/numbering.xml','word/_rels/document.xml.rels']){assert.ok(parts[path]);wordXml(parts[path])}assert.ok(parts['_rels/.rels'].includes('officeDocument'));assert.ok(parts['[Content_Types].xml'].includes('wordprocessingml.document.main+xml'));assert.equal(wordElements(parts['word/document.xml'],'t').map(node=>node.textContent).join(''),'TitleA & B < C');
}));
test('DOCX run properties preserve marks and override inherited fonts without duplicate properties',()=>withEditor('<p style="font-family:Calibri;color:blue"><span style="font-family:Arial;font-size:16px;color:red"><strong><em><u>Styled</u></em></strong></span></p>',e=>{
 const xml=docxParts(e)['word/document.xml'],run=wordElements(xml,'r')[0],props=run.getElementsByTagNameNS(wordNamespace,'rPr')[0];const names=[...props.children].map(node=>node.localName);assert.equal(new Set(names).size,names.length);assert.equal(props.getElementsByTagNameNS(wordNamespace,'rFonts')[0].getAttributeNS(wordNamespace,'ascii'),'Arial');assert.equal(props.getElementsByTagNameNS(wordNamespace,'sz')[0].getAttributeNS(wordNamespace,'val'),'24');assert.equal(props.getElementsByTagNameNS(wordNamespace,'color')[0].getAttributeNS(wordNamespace,'val'),'FF0000');for(const name of ['b','i','u'])assert.ok(names.includes(name));
}));
test('DOCX paragraph spacing, shading and borders use proper units and property order',()=>withEditor('<p style="margin-top:6pt;margin-bottom:12pt;line-height:1.5;text-align:center;border-bottom:2pt dashed red;background-color:blue">Block</p>',e=>{
 const xml=docxParts(e)['word/document.xml'],props=wordElements(xml,'pPr')[0];assert.deepEqual([...props.children].map(node=>node.localName),['pStyle','pBdr','shd','spacing','jc']);const spacing=props.getElementsByTagNameNS(wordNamespace,'spacing')[0];assert.equal(spacing.getAttributeNS(wordNamespace,'before'),'120');assert.equal(spacing.getAttributeNS(wordNamespace,'after'),'240');assert.equal(spacing.getAttributeNS(wordNamespace,'line'),'360');assert.equal(wordElements(xml,'bottom')[0].getAttributeNS(wordNamespace,'sz'),'16');assert.equal(wordElements(xml,'shd')[0].getAttributeNS(wordNamespace,'fill'),'0000FF');
}));
test('DOCX lists retain start values and nested levels with valid numbering child order',()=>withEditor('<ol start="3"><li><p>First</p><ul><li><p>Nested</p></li></ul></li><li><p>Second</p></li></ol>',e=>{
 const parts=docxParts(e),numbering=wordXml(parts['word/numbering.xml']).documentElement;assert.deepEqual([...numbering.children].map(node=>node.localName),['abstractNum','abstractNum','num','num']);assert.ok(wordElements(parts['word/numbering.xml'],'startOverride').some(node=>node.getAttributeNS(wordNamespace,'val')==='3'));assert.ok(wordElements(parts['word/document.xml'],'ilvl').some(node=>node.getAttributeNS(wordNamespace,'val')==='1'));
}));
test('DOCX tables retain rows, cells, column widths and header text',()=>withEditor('<table><tr><th><p>Heading</p></th><th><p>Value</p></th></tr><tr><td><p>Item</p></td><td><p>42</p></td></tr></table>',e=>{
 const xml=docxParts(e)['word/document.xml'];assert.equal(wordElements(xml,'tbl').length,1);assert.equal(wordElements(xml,'tr').length,2);assert.equal(wordElements(xml,'tc').length,4);assert.equal(wordElements(xml,'gridCol').length,2);assert.equal(wordElements(xml,'tblHeader').length,1);assert.ok(wordElements(xml,'t').some(node=>node.textContent==='42'));
}));
test('DOCX hyperlinks use escaped external relationships and remain actual text',()=>withEditor('<p><a href="https://example.test/?a=1&amp;b=2">Link</a></p>',e=>{
 const parts=docxParts(e),relationship=[...wordXml(parts['word/_rels/document.xml.rels']).documentElement.children].find(node=>node.getAttribute('Type').endsWith('/hyperlink'));assert.equal(relationship.getAttribute('Target'),'https://example.test/?a=1&b=2');assert.equal(relationship.getAttribute('TargetMode'),'External');assert.equal(wordElements(parts['word/document.xml'],'hyperlink')[0].textContent,'Link');
}));
test('DOCX unsupported image sources, merged cells and code blocks fail explicitly without changing source',()=>{
 for(const html of ['<p>Text</p><img src="data:image/png;base64,abc">','<table><tr><td colspan="2"><p>Merged</p></td></tr></table>','<pre><code>Code</code></pre>'])withEditor(html,e=>{const before=e.getHTML();assert.throws(()=>exportDocsDocx(e),/does not yet support|DOCX image/);assert.equal(e.getHTML(),before)});
});
test('DOCX export refuses unsupported inline line heights and transparent colours',()=>{
 for(const html of ['<p><span style="line-height:2">Text</span></p>','<p style="color:rgba(255,0,0,0.5)">Text</p>'])withEditor(html,e=>assert.throws(()=>exportDocsDocx(e),/cannot preserve|does not support/));
});
test('DOCX named styles and page breaks retain real OOXML identities without source mutation',()=>withEditor('<p data-doc-style="Title">Title</p><div data-page-break="true"></div><p data-doc-style="Subtitle">Subtitle</p>',e=>{
 const before=e.getHTML(),xml=docxParts(e)['word/document.xml'];assert.deepEqual(wordElements(xml,'pStyle').map(node=>node.getAttributeNS(wordNamespace,'val')),['Title','Subtitle']);assert.equal(wordElements(xml,'br')[0].getAttributeNS(wordNamespace,'type'),'page');assert.equal(e.getHTML(),before);
}));
test('DOCX writes an artifact for independent Office package-reader validation',async()=>withEditor('<h1>Export validation</h1><p><strong>Bold</strong> and plain</p><ul><li><p>List item</p></li></ul><table><tr><th><p>Header</p></th></tr><tr><td><p>Cell value</p></td></tr></table>',e=>{
 const {mkdirSync,writeFileSync}=awaitImportFs;mkdirSync(new URL('../work/',import.meta.url),{recursive:true});writeFileSync(new URL('../work/docx-validation.docx',import.meta.url),exportDocsDocx(e));
}));
test('DOCX refuses invalid XML text and out-of-range values before producing a package',()=>{
 const source=text=>({getJSON:()=>({type:'doc',content:[{type:'paragraph',content:[{type:'text',text}]}]})});assert.throws(()=>exportDocsDocx(source('bad\u0000text')),/XML cannot represent/);assert.throws(()=>exportDocsDocx(source('\uD800')),/XML cannot represent/);
 const invalid={getJSON:()=>({type:'doc',content:[{type:'paragraph',attrs:{lineHeight:'bad%'},content:[{type:'text',text:'Text'}]}]})};assert.throws(()=>exportDocsDocx(invalid),/line height/);
});
test('DOCX preserves ordered-list marker types and inherited table-cell alignment',()=>withEditor('<ol type="A"><li><p>Letter</p></li></ol><table><tr><td style="text-align:right"><p>Aligned</p></td></tr></table>',e=>{
 const parts=docxParts(e);assert.equal(wordElements(parts['word/numbering.xml'],'numFmt')[0].getAttributeNS(wordNamespace,'val'),'upperLetter');assert.ok(wordElements(parts['word/document.xml'],'jc').some(node=>node.getAttributeNS(wordNamespace,'val')==='right'));
}));

const {importDocsDocx}=await import('../src/docs-docx-import.ts');
const {zipSync,strToU8}=await import('fflate');
function modifiedDocx(e,change){const parts=unzipSync(exportDocsDocx(e));change(parts);return zipSync(parts)}
test('DOCX imports an independent Python-written document as real headings, marks, lists and tables',()=>{
 const result=importDocsDocx(awaitImportFs.readFileSync(new URL('./fixtures/independent-basic.docx',import.meta.url)));withEditor(result.html,e=>{
  assert.ok(e.getText().includes('Independent DOCX import fixture'));assert.ok(e.getText().includes('Straße & café.'));assert.ok(e.getText().includes('Independent cell'));assert.equal(e.getJSON().content[0].type,'heading');let bold=false,lists=0,cells=0;e.state.doc.descendants(node=>{if(node.isText&&node.text.includes('Bold from another writer'))bold=node.marks.some(mark=>mark.type.name==='bold');if(node.type.name==='orderedList')lists++;if(['tableCell','tableHeader'].includes(node.type.name))cells++});assert.equal(bold,true);assert.equal(lists,1);assert.equal(cells,4);
 });assert.equal(result.pageLayout.size,'Letter');assert.equal(result.pageLayout.orientation,'Portrait');assert.equal(result.pageLayout.margins.top,25.4);
});
test('DOCX supported export/import round trip retains explicit paragraph and run formatting',()=>withEditor('<p style="margin-top:6pt;margin-bottom:12pt;line-height:1.5;border-bottom:2pt dashed red;background-color:blue"><span style="font-family:Arial;font-size:14pt;color:red"><strong>Formatted</strong></span></p>',e=>{
 const imported=importDocsDocx(exportDocsDocx(e));withEditor(imported.html,reopened=>{const p=reopened.getJSON().content[0];assert.equal(p.attrs.spacingBefore,6);assert.equal(p.attrs.spacingAfter,12);assert.equal(p.attrs.lineHeight,'1.5');assert.equal(p.attrs.borderBottom,'2pt dashed rgb(255, 0, 0)');assert.equal(p.attrs.backgroundColor,'rgb(0, 0, 255)');assert.equal(reopened.getText(),'Formatted');assert.ok(p.content[0].marks.some(mark=>mark.type==='bold'));const style=p.content[0].marks.find(mark=>mark.type==='textStyle');assert.equal(style.attrs.fontFamily,'Arial');assert.equal(style.attrs.fontSize,'14pt');assert.equal(style.attrs.color,'rgb(255, 0, 0)')});
}));
test('DOCX nested numbering and ordered marker starts remain editable list structure',()=>withEditor('<ol start="3" type="A"><li><p>First</p><ul><li><p>Nested</p></li></ul></li><li><p>Second</p></li></ol>',e=>{
 const imported=importDocsDocx(exportDocsDocx(e));withEditor(imported.html,reopened=>{assert.equal(reopened.getJSON().content[0].type,'orderedList');assert.equal(reopened.getJSON().content[0].attrs.start,3);assert.equal(reopened.getJSON().content[0].attrs.type,'A');assert.equal(reopened.getJSON().content[0].content[0].content[1].type,'bulletList');assert.ok(reopened.getText().includes('Nested'))});
}));
test('DOCX normal-weight title runs survive native saves and actual Bold toggles',()=>withEditor('<p data-doc-style="Title">Normal title</p>',e=>{
 const bytes=modifiedDocx(e,parts=>{parts['word/styles.xml']=strToU8(strFromU8(parts['word/styles.xml']).replace(/(<w:style w:type="paragraph" w:styleId="Title">[\s\S]*?)<w:b\/>/,'$1<w:b w:val="0"/>'))});const imported=importDocsDocx(bytes);withEditor(imported.html,reopened=>{
  reopened.commands.setTextSelection({from:1,to:7});assert.equal(reopened.isActive('bold'),false);assert.equal(reopened.getAttributes('textStyle').fontWeight,'400');runDocsCommand(reopened,'bold');assert.equal(reopened.isActive('bold'),true);assert.notEqual(reopened.getAttributes('textStyle').fontWeight,'400');runDocsCommand(reopened,'bold');assert.equal(reopened.isActive('bold'),false);assert.equal(reopened.getAttributes('textStyle').fontWeight,'400');const native=createDocsEditor(reopened.getHTML());assert.equal(native.getHTML(),reopened.getHTML());native.destroy();assert.ok(wordElements(docxParts(reopened)['word/document.xml'],'b').some(node=>node.getAttributeNS(wordNamespace,'val')==='0'));
 });
}));
test('DOCX standard highlights remain highlight marks and override overlapping run shading',()=>withEditor('<p>Text</p>',e=>{
 const bytes=modifiedDocx(e,parts=>{parts['word/document.xml']=strToU8(strFromU8(parts['word/document.xml']).replace('<w:rPr></w:rPr>','<w:rPr><w:highlight w:val="yellow"/><w:shd w:val="clear" w:fill="0000FF"/></w:rPr>'))});const imported=importDocsDocx(bytes);withEditor(imported.html,reopened=>{const marks=reopened.getJSON().content[0].content[0].marks;assert.ok(marks.some(mark=>mark.type==='highlight'&&mark.attrs.color==='#ffff00'));assert.ok(!marks.find(mark=>mark.type==='textStyle')?.attrs.backgroundColor);assert.equal(wordElements(docxParts(reopened)['word/document.xml'],'highlight')[0].getAttributeNS(wordNamespace,'val'),'yellow')});assert.ok(imported.warnings.some(warning=>warning.includes('Overlapping')));
}));
test('DOCX imports horizontal and vertical merged cells without inventing cell content',()=>withEditor('<p>Source</p>',e=>{
 const table='<w:tbl><w:tblGrid><w:gridCol w:w="2000"/><w:gridCol w:w="2000"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:gridSpan w:val="2"/><w:vMerge w:val="restart"/></w:tcPr><w:p><w:r><w:t>Merged</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:tcPr><w:gridSpan w:val="2"/><w:vMerge/></w:tcPr><w:p/></w:tc></w:tr></w:tbl>';
 const imported=importDocsDocx(modifiedDocx(e,parts=>{parts['word/document.xml']=strToU8(strFromU8(parts['word/document.xml']).replace(/<w:body>[\s\S]*<\/w:body>/,'<w:body>'+table+'</w:body>'))}));withEditor(imported.html,reopened=>{assert.equal(reopened.getText().trim(),'Merged');const cell=reopened.getJSON().content[0].content[0].content[0];assert.equal(cell.attrs.colspan,2);assert.equal(cell.attrs.rowspan,2);const native=createDocsEditor(reopened.getHTML());assert.equal(native.getHTML(),reopened.getHTML());native.destroy()});assert.ok(imported.warnings.some(warning=>warning.includes('Merge structure')));
}));
test('DOCX text and unsafe links cannot inject HTML, script handlers or external images',()=>withEditor('<p>Text</p>',e=>{
 const imported=importDocsDocx(modifiedDocx(e,parts=>{parts['word/document.xml']=strToU8(strFromU8(parts['word/document.xml']).replace('<w:t xml:space="preserve">Text</w:t>','<w:t xml:space="preserve">&lt;img src=x onerror=bad()&gt;</w:t>'));}));withEditor(imported.html,reopened=>{assert.equal(reopened.getText(),'<img src=x onerror=bad()>');assert.doesNotMatch(reopened.getHTML(),/<img/)});
 const links=importDocsDocx(modifiedDocx(e,parts=>{parts['word/document.xml']=strToU8(strFromU8(parts['word/document.xml']).replace('<w:r>','<w:hyperlink r:id="evil"><w:r>').replace('</w:r>','</w:r></w:hyperlink>'));parts['word/_rels/document.xml.rels']=strToU8(strFromU8(parts['word/_rels/document.xml.rels']).replace('</Relationships>','<Relationship Id="evil" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="javascript:bad()" TargetMode="External"/></Relationships>'))}));assert.doesNotMatch(links.html,/href=/);assert.ok(links.warnings.some(warning=>warning.includes('hyperlink')));
}));
test('wrong Office types, malformed XML and object-only documents are rejected explicitly',()=>withEditor('<p>Text</p>',e=>{
 for(const change of [parts=>parts['[Content_Types].xml']=strToU8(strFromU8(parts['[Content_Types].xml']).replace('wordprocessingml.document.main+xml','spreadsheetml.sheet.main+xml')),parts=>parts['word/document.xml']=strToU8('<broken>'),parts=>parts['word/document.xml']=strToU8(strFromU8(parts['word/document.xml']).replace(/<w:t[^>]*>Text<\/w:t>/,'<w:drawing/>'))])assert.throws(()=>importDocsDocx(modifiedDocx(e,change)),/supported|Malformed/);
}));

test('independent DOCX import edit native persistence export produces an independently readable artifact',()=>{
 const imported=importDocsDocx(awaitImportFs.readFileSync(new URL('./fixtures/independent-basic.docx',import.meta.url)));
 withEditor(imported.html,e=>{e.commands.insertContentAt(e.state.doc.content.size,{type:'paragraph',content:[{type:'text',text:'Edited in Adigun'}]});const native=JSON.parse(JSON.stringify({html:e.getHTML(),importInfo:{format:'docx',profile:'docx-subset-v1',sourceName:'Independent.docx',warnings:imported.warnings}}));withEditor(native.html,reopened=>{assert.ok(reopened.getText().includes('Edited in Adigun'));assert.equal(reopened.getJSON().content[0].type,'heading');awaitImportFs.writeFileSync(new URL('../work/docx-import-roundtrip.docx',import.meta.url),exportDocsDocx(reopened))})});
});

test('DOCX import rejects cyclic style inheritance and enforced document protection',()=>withEditor('<p>Text</p>',e=>{
 assert.throws(()=>importDocsDocx(modifiedDocx(e,parts=>{parts['word/styles.xml']=strToU8(strFromU8(parts['word/styles.xml']).replace('<w:style w:type="paragraph" w:styleId="Normal" w:default="1">','<w:style w:type="paragraph" w:styleId="Normal" w:default="1"><w:basedOn w:val="Normal"/>'))})),/Cyclic/);
 assert.throws(()=>importDocsDocx(modifiedDocx(e,parts=>{parts['word/settings.xml']=strToU8('<w:settings xmlns:w="'+wordNamespace+'"><w:documentProtection w:enforcement="1"/></w:settings>');parts['word/_rels/document.xml.rels']=strToU8(strFromU8(parts['word/_rels/document.xml.rels']).replace('</Relationships>','<Relationship Id="settings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/></Relationships>'))})),/Protected/);
}));

test('page setup reaches real DOCX section properties and independent reader artifact',()=>withEditor('<h1>Page layout validation</h1><p>Landscape Letter</p>',e=>{
 const bytes=exportDocsDocx(e,{size:'Letter',orientation:'Landscape',margins:{top:12.7,right:12.7,bottom:12.7,left:12.7}}),parts=unzipSync(bytes),xml=strFromU8(parts['word/document.xml']);assert.match(xml,/w:w="15840" w:h="12240" w:orient="landscape"/);assert.match(xml,/w:top="720" w:right="720" w:bottom="720" w:left="720"/);awaitImportFs.writeFileSync(new URL('../work/docx-layout-validation.docx',import.meta.url),bytes);
}));

test('single-section supported DOCX size/margins survive import and re-export; multi-section layout is disclosed',()=>withEditor('<p>Geometry</p>',e=>{
 const imported=importDocsDocx(exportDocsDocx(e,{size:'Letter',orientation:'Landscape',margins:{top:12.7,right:12.7,bottom:12.7,left:12.7}}));assert.equal(imported.pageLayout.size,'Letter');assert.equal(imported.pageLayout.orientation,'Landscape');assert.ok(Math.abs(imported.pageLayout.margins.left-12.7)<1e-8);const xml=strFromU8(unzipSync(exportDocsDocx(e,imported.pageLayout))['word/document.xml']);assert.match(xml,/w:w="15840" w:h="12240"/);
 const multi=importDocsDocx(modifiedDocx(e,parts=>{parts['word/document.xml']=strToU8(strFromU8(parts['word/document.xml']).replace('<w:p>','<w:p><w:pPr><w:sectPr/></w:pPr>'))}));assert.equal(multi.pageLayout,undefined);assert.ok(multi.warnings.some(warning=>warning.includes('Multiple')));
}));

const {applyDocsPageLayout,readDocsPageLayout}=await import('../src/docs-page-history.ts');
const {defaultDocsPageLayout,marginPresets}=await import('../src/docs-page-layout.ts');
test('page setup shares undo/redo order with adjacent typing and isolates every layout choice',()=>withEditor('<p>Original</p>',e=>{
 e.commands.setTextSelection(9);runDocsCommand(e,'insertText',' before');const before=e.getHTML(),selection=e.state.selection.to;
 const landscape={...defaultDocsPageLayout,orientation:'Landscape'};assert.equal(applyDocsPageLayout(e,landscape),true);assert.equal(e.getHTML(),before);assert.equal(e.state.selection.to,selection);
 runDocsCommand(e,'insertText',' after');assert.equal(runDocsCommand(e,'undo'),true);assert.equal(e.getHTML(),before);assert.equal(readDocsPageLayout(e).orientation,'Landscape');
 assert.equal(runDocsCommand(e,'undo'),true);assert.equal(readDocsPageLayout(e),undefined);assert.equal(e.getHTML(),before);assert.equal(runDocsCommand(e,'undo'),true);assert.equal(e.getText(),'Original');
 runDocsCommand(e,'redo');runDocsCommand(e,'redo');runDocsCommand(e,'redo');assert.equal(e.getText(),'Original before after');assert.equal(readDocsPageLayout(e).orientation,'Landscape');
 applyDocsPageLayout(e,{...landscape,size:'Letter'});applyDocsPageLayout(e,{...landscape,size:'Letter',margins:marginPresets.Narrow});runDocsCommand(e,'undo');assert.equal(readDocsPageLayout(e).size,'Letter');assert.deepEqual(readDocsPageLayout(e).margins,defaultDocsPageLayout.margins);runDocsCommand(e,'undo');assert.equal(readDocsPageLayout(e).size,'A4');runDocsCommand(e,'undo');assert.equal(e.getText(),'Original before');
}));
test('layout-only transactions and initial settings cannot append content to a table-ending import',()=>{
 const html='<table><tr><td><p>Cell</p></td></tr></table>',layout={size:'Letter',orientation:'Landscape',margins:marginPresets.Narrow};const e=createDocsEditor(html,layout);try{const content=e.getHTML();assert.equal(e.state.doc.childCount,1);assert.equal(e.can().undo(),false);assert.equal(e.state.doc.lastChild.type.name,'table');applyDocsPageLayout(e,{...layout,size:'A3'});assert.equal(e.getHTML(),content);runDocsCommand(e,'undo');assert.equal(e.getHTML(),content);assert.equal(readDocsPageLayout(e).size,'Letter');runDocsCommand(e,'redo');assert.equal(e.getHTML(),content)}finally{e.destroy()}
});
test('no-op, malformed and read-only page setup creates no undo work; returned layouts cannot mutate history',()=>withEditor('<p>Original</p>',e=>{
 assert.equal(applyDocsPageLayout(e,defaultDocsPageLayout),false);assert.equal(e.can().undo(),false);assert.equal(applyDocsPageLayout(e,{...defaultDocsPageLayout,size:'Bad'}),false);e.setEditable(false);assert.equal(applyDocsPageLayout(e,{...defaultDocsPageLayout,size:'A3'}),false);e.setEditable(true);const layout={...defaultDocsPageLayout,size:'Letter',margins:{...marginPresets.Narrow}};applyDocsPageLayout(e,layout);layout.margins.left=99;const read=readDocsPageLayout(e);read.margins.left=88;assert.equal(readDocsPageLayout(e).margins.left,12.7);runDocsCommand(e,'undo');assert.equal(readDocsPageLayout(e),undefined);
}));
test('page settings survive native/session reopen, remain per document and reach export after undo',()=>{
 const layout={size:'Letter',orientation:'Landscape',margins:marginPresets.Narrow},e=ensureDocsSession('page-history','<p>First</p>',layout),other=ensureDocsSession('other-page-history','<p>Second</p>');let saved;setDocsChangeHandler('page-history',(html,pageLayout)=>{saved={html,pageLayout}});applyDocsPageLayout(e,{...layout,size:'A3'});assert.equal(saved.pageLayout.size,'A3');assert.equal(readDocsPageLayout(other),undefined);assert.equal(ensureDocsSession('page-history','<p>Stale</p>',defaultDocsPageLayout),e);runDocsCommand(e,'undo');assert.equal(saved.pageLayout.size,'Letter');const reopened=createDocsEditor(saved.html,JSON.parse(JSON.stringify(saved.pageLayout)));try{assert.equal(reopened.can().undo(),false);assert.equal(readDocsPageLayout(reopened).size,'Letter');const xml=strFromU8(unzipSync(exportDocsDocx(reopened))['word/document.xml']);assert.match(xml,/w:w="15840" w:h="12240" w:orient="landscape"/)}finally{reopened.destroy()}
});

const {insertDocsSymbol}=await import('../src/docs-symbols.ts');
test('symbol insertion replaces selected text literally and preserves active font/marks',()=>withEditor('<p><strong><span style="font-family:Courier New;font-size:18pt">Hello</span></strong></p>',e=>{
 e.commands.setTextSelection({from:1,to:6});assert.equal(insertDocsSymbol(e,'Ω'),true);assert.equal(e.getText(),'Ω');assert.equal(e.isActive('bold'),true);assert.equal(e.getAttributes('textStyle').fontFamily,'Courier New');assert.equal(e.getAttributes('textStyle').fontSize,'18pt');assert.equal(insertDocsSymbol(e,'&'),true);assert.equal(e.getText(),'Ω&');assert.match(e.getHTML(),/&amp;/);
}));
test('symbols isolate undo/redo from adjacent typing and survive native/DOCX round trips',()=>withEditor('<p>Start</p>',e=>{
 e.commands.setTextSelection(6);runDocsCommand(e,'insertText',' before');const before=e.getText();insertDocsSymbol(e,'𝛂');const inserted=e.getText();runDocsCommand(e,'insertText',' after');runDocsCommand(e,'undo');assert.equal(e.getText(),inserted);runDocsCommand(e,'undo');assert.equal(e.getText(),before);runDocsCommand(e,'undo');assert.equal(e.getText(),'Start');runDocsCommand(e,'redo');runDocsCommand(e,'redo');const reopened=createDocsEditor(e.getHTML());try{assert.equal(reopened.getText(),inserted);const imported=importDocsDocx(exportDocsDocx(reopened));withEditor(imported.html,roundtrip=>assert.equal(roundtrip.getText(),inserted));awaitImportFs.writeFileSync(new URL('../work/docx-symbol-validation.docx',import.meta.url),exportDocsDocx(reopened))}finally{reopened.destroy()}
}));
test('symbol insertion works in table text but refuses invalid/read-only/nontext selections without mutation',()=>withEditor('<table><tr><td><p>Cell</p></td></tr></table>',e=>{
 e.commands.setTextSelection(4);assert.equal(insertDocsSymbol(e,'€'),true);const before=e.getHTML();e.setEditable(false);assert.equal(insertDocsSymbol(e,'Ω'),false);e.setEditable(true);assert.equal(insertDocsSymbol(e,'bad'),false);e.commands.setNodeSelection(0);assert.equal(insertDocsSymbol(e,'Ω'),false);assert.equal(e.getHTML(),before);
}));

test('select-all symbol replacement is explicit and undoable without losing original content',()=>withEditor('<p>First</p><p>Second</p>',e=>{const before=e.getHTML();e.commands.selectAll();assert.equal(insertDocsSymbol(e,'Ω'),true);assert.equal(e.getText(),'Ω');runDocsCommand(e,'undo');assert.equal(e.getHTML(),before)}));

const {readDocsStatistics,documentStatistics}=await import('../src/docs-statistics.ts');
test('statistics preserve word continuity across formatting and exclude structural breaks from characters',()=>withEditor('<p><strong>Hel</strong>lo world</p><p>Ω &amp; 😀</p><p></p>',e=>{
 const s=documentStatistics(e);assert.equal(s.words,3);assert.equal(s.characters,16);assert.equal(s.charactersWithoutSpaces,13);assert.equal(s.paragraphs,2);assert.equal(docsWordCount(e),3);assert.equal(Object.isFrozen(s),true);
}));
test('statistics distinguish full document and selected text without changing content/history/selection',()=>withEditor('<p>Alpha beta</p><p>Gamma</p>',e=>{
 e.commands.setTextSelection({from:1,to:6});const before=e.getHTML(),selection=e.state.selection.to;const s=readDocsStatistics(e);assert.equal(s.document.words,3);assert.equal(s.selection.words,1);assert.equal(s.selection.characters,5);assert.equal(s.selection.paragraphs,1);assert.equal(e.getHTML(),before);assert.equal(e.state.selection.to,selection);assert.equal(e.can().undo(),false);e.commands.selectAll();assert.deepEqual(readDocsStatistics(e).selection,s.document);e.commands.setTextSelection(1);assert.equal(readDocsStatistics(e).selection,undefined);
}));
test('table selection counts only selected cells, while inline images contribute no alt text or characters',()=>withEditor('<p>A<img src="data:image/png;base64,abc" alt="Not counted">B</p><table><tr><td><p>one</p></td><td><p>two</p></td></tr><tr><td><p>three</p></td><td><p>four</p></td></tr></table>',e=>{
 assert.equal(documentStatistics(e).words,6);assert.equal(documentStatistics(e).characters,17);const cells=[];e.state.doc.descendants((node,pos)=>{if(node.type.name==='tableCell')cells.push(pos)});e.commands.setCellSelection({anchorCell:cells[0],headCell:cells[2]});const selected=readDocsStatistics(e).selection;assert.equal(selected.words,2);assert.equal(selected.characters,8);assert.equal(selected.paragraphs,2);
}));
test('live statistics update on edit/undo and recompute after native/DOCX round trips',()=>withEditor('<p>First</p>',e=>{
 const first=documentStatistics(e);e.commands.setTextSelection(6);runDocsCommand(e,'insertText',' second');assert.equal(documentStatistics(e).words,2);runDocsCommand(e,'undo');assert.deepEqual(documentStatistics(e),first);runDocsCommand(e,'redo');const reopened=createDocsEditor(e.getHTML());try{assert.deepEqual(documentStatistics(reopened),documentStatistics(e));const imported=importDocsDocx(exportDocsDocx(reopened));withEditor(imported.html,roundtrip=>assert.deepEqual(documentStatistics(roundtrip),documentStatistics(e)))}finally{reopened.destroy()}
}));

test('hard breaks and Unicode line/paragraph separators separate words without adding character totals',()=>withEditor('<p>A<br>B</p><pre><code>C\nD\u2028E\u2029F</code></pre>',e=>{const s=documentStatistics(e);assert.equal(s.words,6);assert.equal(s.characters,6);assert.equal(s.charactersWithoutSpaces,6);assert.equal(s.paragraphs,2)}));

test('DOCX embeds genuine PNG bytes with valid image relationships, drawing dimensions and alt text',()=>{const bytes=sampleMetadataPng(),src='data:image/png;base64,'+Buffer.from(bytes).toString('base64');withEditor('<p>Before</p><img src="'+src+'" alt="Image &amp; sample">',e=>{const before=e.getHTML(),parts=unzipSync(exportDocsDocx(e));assert.deepEqual(parts['word/media/image1.png'],bytes);const xml=wordXml(strFromU8(parts['word/document.xml'])),blip=xml.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main','blip')[0],id=blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','embed'),rels=wordXml(strFromU8(parts['word/_rels/document.xml.rels']));assert.ok([...rels.documentElement.children].some(node=>node.getAttribute('Id')===id&&node.getAttribute('Target')==='media/image1.png'));const extent=xml.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing','extent')[0];assert.ok(Number(extent.getAttribute('cx'))>0);assert.ok(Number(extent.getAttribute('cy'))>0);assert.equal(xml.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing','docPr')[0].getAttribute('descr'),'Image & sample');assert.equal(e.getHTML(),before)})});

test('Slides selected font commands retain canonical native rich data and use external project history',async()=>{
 const {createSlideTextEditor,readSlideRich,runSlideFontCommand}=await import('../src/slides-text-engine.ts');
 const {slideRichText}=await import('../src/slides-rich.ts');
 const editor=createSlideTextEditor('Hello world');document.body.appendChild(editor.view.dom);
 try{editor.commands.setTextSelection({from:1,to:6});for(const c of ['bold','italic','underline','strikeThrough','subscript'])assert.equal(runSlideFontCommand(editor,c),true);assert.equal(runSlideFontCommand(editor,'superscript'),true);assert.equal(editor.isActive('subscript'),false);assert.equal(runSlideFontCommand(editor,'fontName','Arial'),true);assert.equal(runSlideFontCommand(editor,'fontSize','24pt'),true);assert.equal(runSlideFontCommand(editor,'foreColor','#123456'),true);assert.equal(runSlideFontCommand(editor,'hiliteColor','#ffff00'),true);const rich=readSlideRich(editor);assert.equal(slideRichText(rich),'Hello world');assert.equal(rich.content[0].content[0].text,'Hello');assert.equal(rich.content[0].content[1].marks,undefined);assert.equal(editor.extensionManager.extensions.some(e=>e.name==='undoRedo'),false);assert.equal(runSlideFontCommand(editor,'fontName','url(bad)'),false);assert.equal(runSlideFontCommand(editor,'fontSize','999pt'),false);assert.equal(runSlideFontCommand(editor,'growFont'),true);assert.equal(readSlideRich(editor).content[0].content[0].marks.find(m=>m.type==='textStyle').attrs.fontSize,'26pt');assert.equal(runSlideFontCommand(editor,'shrinkFont'),true);assert.equal(readSlideRich(editor).content[0].content[0].marks.find(m=>m.type==='textStyle').attrs.fontSize,'24pt');assert.equal(runSlideFontCommand(editor,'clearFormatting'),true);assert.equal(readSlideRich(editor).content[0].content[0].marks,undefined);editor.commands.setTextSelection(6);editor.commands.setBold();editor.commands.setHardBreak();editor.commands.insertContent({type:'text',text:'New line'});assert.equal(slideRichText(readSlideRich(editor)),'Hello\nNew line world')}finally{editor.destroy()}
});

test('Slides alignment applies only selected paragraphs and retains mixed paragraph selection state',async()=>{
 const {createSlideTextEditor,readSlideRich,runSlideFontCommand,readSlideAlignment}=await import('../src/slides-text-engine.ts');
 const editor=createSlideTextEditor('One\nTwo\nThree');document.body.appendChild(editor.view.dom);
 try{editor.commands.setTextSelection(6);assert.equal(readSlideAlignment(editor),'left');assert.equal(runSlideFontCommand(editor,'justifyCenter'),true);assert.deepEqual(readSlideRich(editor).content.map(p=>p.attrs?.textAlign??'left'),['left','center','left']);assert.equal(readSlideAlignment(editor),'center');editor.commands.selectAll();assert.equal(readSlideAlignment(editor),null);assert.equal(runSlideFontCommand(editor,'justifyRight'),true);assert.equal(readSlideAlignment(editor),'right');assert.deepEqual(readSlideRich(editor).content.map(p=>p.attrs.textAlign),['right','right','right']);assert.equal(runSlideFontCommand(editor,'justifyFull'),true);assert.equal(readSlideAlignment(editor),'justify');assert.equal(runSlideFontCommand(editor,'justifyLeft'),true);assert.equal(readSlideAlignment(editor),'left')}finally{editor.destroy()}
});


test('native HTML retains significant leading/trailing/multiple spaces and tabs across styled runs and hard breaks',()=>withEditor('<p>  Leading <strong>  bold\t middle  </strong> trailing  </p><p>\tTabbed\t\tvalue\t</p><p>First<br>  Second  </p>',e=>{
 const expected=['  Leading '+'  bold\t middle  '+' trailing  ','\tTabbed\t\tvalue\t','First'+'  Second  '];assert.deepEqual(e.state.doc.content.content.map(node=>node.textContent),expected);const html=e.getHTML();withEditor(html,reopened=>{assert.equal(reopened.getHTML(),html);assert.deepEqual(reopened.state.doc.content.content.map(node=>node.textContent),expected);assert.ok(reopened.getJSON().content[0].content.some(node=>node.marks?.some(mark=>mark.type==='bold')));assert.equal(reopened.getJSON().content[2].content.filter(node=>node.type==='hardBreak').length,1)});
}));
test('Docs HTML newline normalization produces hard breaks while formatting whitespace between blocks is ignored',()=>withEditor('<p>One\nTwo\r\nThree\rFour<br> Five</p>\n  <p>Next</p>',e=>{
 assert.equal(e.state.doc.childCount,2);const first=e.getJSON().content[0];assert.deepEqual(first.content.filter(node=>node.type==='text').map(node=>node.text),['One','Two','Three','Four',' Five']);assert.equal(first.content.filter(node=>node.type==='hardBreak').length,4);const html=e.getHTML();withEditor(html,reopened=>{assert.equal(reopened.getHTML(),html);assert.equal(reopened.getJSON().content[0].content.filter(node=>node.type==='hardBreak').length,4);assert.equal(reopened.state.doc.child(1).textContent,'Next')});
}));
test('significant Word/native paragraph spaces and tabs survive real DOCX serialization and fresh import',()=>withEditor('<p>  Alpha\t\tBeta  </p><p>One\nTwo<br> Three  </p>',e=>{
 const bytes=exportDocsDocx(e),xml=docxParts(e)['word/document.xml'];assert.ok(wordElements(xml,'t').every(node=>node.getAttributeNS('http://www.w3.org/XML/1998/namespace','space')==='preserve'));assert.equal(wordElements(xml,'tab').length,2);assert.equal(wordElements(xml,'br').length,2);const imported=importDocsDocx(bytes);withEditor(imported.html,reopened=>{assert.equal(reopened.state.doc.child(0).textContent,'  Alpha\t\tBeta  ');assert.deepEqual(reopened.getJSON().content[1].content.filter(node=>node.type==='text').map(node=>node.text),['One','Two',' Three  ']);assert.equal(reopened.getJSON().content[1].content.filter(node=>node.type==='hardBreak').length,2);const native=createDocsEditor(reopened.getHTML());try{assert.equal(native.getHTML(),reopened.getHTML());assert.equal(native.state.doc.child(0).textContent,'  Alpha\t\tBeta  ')}finally{native.destroy()}});
}));
