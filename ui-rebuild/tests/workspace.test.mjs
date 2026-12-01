import {JSDOM,VirtualConsole}from'jsdom';
import{readFileSync,readdirSync}from'node:fs';
import assert from'node:assert/strict';
const assets=new URL('../dist/assets/',import.meta.url);
const js=readdirSync(assets).find(x=>x.endsWith('.js'));
const errors=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(String(e)));vc.on('error',e=>errors.push(String(e)));
const dom=new JSDOM('<div id="adigun-suite-root"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/',virtualConsole:vc});
dom.window.Range.prototype.getBoundingClientRect=()=>({top:0,bottom:0,left:0,right:0,width:0,height:0});
dom.window.Range.prototype.getClientRects=()=>[];
dom.window.eval(readFileSync(new URL(js,assets),'utf8'));
const wait=()=>new Promise(r=>setTimeout(r,100));await wait();const d=dom.window.document;
assert.equal(d.querySelectorAll('.file-row').length,9);assert.ok(d.body.textContent.includes('AdigunFreeDocEditor'));assert.ok(!d.body.textContent.includes('WPS'));
async function click(el){assert.ok(el);el.click();await wait()}
await click([...d.querySelectorAll('.file-main')].find(x=>x.textContent.includes('Docs Quick')));assert.ok(d.querySelector('.document-editor h1'));assert.equal(d.querySelector('.document-editor').dataset.editorEngine,'docs-structured-core');assert.equal(d.querySelectorAll('.document-tabs>.window-tab').length,1);
const docsEngine=d.querySelector('.document-editor').editor;assert.ok(docsEngine);
const styleNames=['Normal','No Spacing','Heading 1','Heading 2','Heading 3','Title','Subtitle'];assert.deepEqual([...d.querySelectorAll('.style-cards button')].map(button=>button.dataset.styleName),styleNames);
for(const style of styleNames){docsEngine.commands.setTextSelection({from:2,to:8});await click(d.querySelector(`[aria-label="Apply style ${style}"]`));assert.equal(docsEngine.state.doc.firstChild.attrs.docStyle,style);assert.equal(docsEngine.state.selection.from,2);assert.equal(docsEngine.state.selection.to,8);assert.equal(d.querySelector(`[aria-label="Apply style ${style}"]`).getAttribute('aria-pressed'),'true');}
await click(d.querySelector('[aria-label="Apply style Title"]'));assert.equal(d.querySelector('.docs-style-gallery').dataset.styleGallery,'docs-named-styles');
const styleBefore=docsEngine.getHTML();d.querySelector('[aria-label="Apply style Normal"]').focus();d.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await wait();assert.equal(d.activeElement.getAttribute('aria-label'),'Apply style No Spacing');assert.equal(docsEngine.getHTML(),styleBefore);


await click(d.querySelector('[aria-label="Paste options"]'));assert.equal(d.activeElement.textContent,'Keep Source');d.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));await wait();assert.equal(d.activeElement.textContent,'Merge Formatting');d.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait();assert.equal(d.querySelector('[role="menu"][aria-label="Paste formatting"]'),null);
let copiedText;Object.defineProperty(dom.window.navigator,'clipboard',{configurable:true,value:{writeText:async text=>{copiedText=text},readText:async()=>'<safe> clipboard'}});
docsEngine.commands.setTextSelection({from:2,to:8});await click(d.querySelector('[aria-label="Copy"]'));assert.ok(copiedText);const beforePaste=docsEngine.getHTML();await click(d.querySelector('[aria-label="Paste options"]'));await click([...d.querySelectorAll('[role="menuitem"]')].find(button=>button.textContent==='Keep Text Only'));assert.ok(docsEngine.getText().includes('<safe> clipboard'));await click(d.querySelector('.quick-access [aria-label="Undo"]'));assert.equal(docsEngine.getHTML(),beforePaste);


const beforePainter=docsEngine.getHTML();docsEngine.commands.setTextSelection({from:2,to:8});await click(d.querySelector('[aria-label="Format Painter"]'));assert.equal(d.querySelector('[aria-label="Format Painter"]').getAttribute('aria-pressed'),'true');assert.ok(d.querySelector('.document-editor').classList.contains('format-painter-active'));
let painterTarget;docsEngine.state.doc.descendants((node,pos)=>{if(node.isText&&node.text.startsWith('This proposal'))painterTarget=pos});docsEngine.commands.setTextSelection({from:painterTarget,to:painterTarget+4});d.querySelector('.document-editor').dispatchEvent(new dom.window.MouseEvent('mouseup',{bubbles:true}));await wait();assert.equal(d.querySelector('[aria-label="Format Painter"]').getAttribute('aria-pressed'),'false');assert.equal(docsEngine.state.doc.resolve(painterTarget).parent.attrs.docStyle,'Title');await click(d.querySelector('.quick-access [aria-label="Undo"]'));assert.equal(docsEngine.getHTML(),beforePainter);
await click(d.querySelector('[aria-label="Format Painter"]'));d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait();assert.equal(d.querySelector('[aria-label="Format Painter"]').getAttribute('aria-pressed'),'false');assert.ok(!d.querySelector('.document-editor').classList.contains('format-painter-active'));
docsEngine.commands.setTextSelection({from:2,to:8});d.querySelector('[aria-label="Format Painter"]').dispatchEvent(new dom.window.MouseEvent('dblclick',{bubbles:true}));await wait();docsEngine.commands.setTextSelection({from:painterTarget,to:painterTarget+4});d.querySelector('.document-editor').dispatchEvent(new dom.window.MouseEvent('mouseup',{bubbles:true}));await wait();assert.equal(d.querySelector('[aria-label="Format Painter"]').getAttribute('aria-pressed'),'true');d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait();await click(d.querySelector('.quick-access [aria-label="Undo"]'));assert.equal(docsEngine.getHTML(),beforePainter);

await click(d.querySelector('[aria-label="Format Painter"]'));await click(d.querySelector('.home-tab'));await click([...d.querySelectorAll('.tab-title')].find(x=>x.textContent.includes('Docs Quick')));assert.equal(d.querySelector('[aria-label="Format Painter"]').getAttribute('aria-pressed'),'false');assert.ok(!d.querySelector('.document-editor').classList.contains('format-painter-active'));
let selectedText;docsEngine.state.doc.descendants((node,pos)=>{if(node.isText&&node.text.startsWith('This proposal'))selectedText=pos});assert.ok(selectedText);
docsEngine.commands.setTextSelection({from:selectedText,to:selectedText+4});await click(d.querySelector('[aria-label="bold"]'));assert.equal(docsEngine.isActive('bold'),true);
await click(d.querySelector('.quick-access [aria-label="Save"]'));let saved=JSON.parse(dom.window.localStorage.getItem('adigun-rebuild-files'));assert.ok(saved.find(f=>f.kind==='docs').html.includes('<strong>This</strong>'));
await click(d.querySelector('.home-tab'));
await click([...d.querySelectorAll('.file-main')].find(x=>x.textContent.includes('Sheets Quick')));assert.equal(d.querySelectorAll('.document-tabs>.window-tab').length,2);assert.equal(d.querySelector('[aria-label="Cell E8"]').value,'12350');assert.equal(d.querySelector('[aria-label="Formula bar"]').value,'=SUM(E2:E7)');
await click([...d.querySelectorAll('.tab-title')].find(x=>x.textContent.includes('Docs Quick')));assert.equal(d.querySelector('.document-editor').editor,docsEngine);
await click(d.querySelector('.quick-access [aria-label="Undo"]'));assert.equal(docsEngine.isActive('bold'),false);
await click(d.querySelector('.quick-access [aria-label="Redo"]'));assert.equal(docsEngine.isActive('bold'),true);
docsEngine.commands.setTextSelection(docsEngine.state.doc.content.size-1);
await click([...d.querySelectorAll('.ribbon-menu nav button')].find(x=>x.textContent==='Insert'));
await click([...d.querySelectorAll('.ribbon-body button')].find(x=>x.textContent==='Table'));
assert.equal(d.activeElement.getAttribute('aria-label'),'Insert 1 by 1 table');d.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await wait();assert.equal(d.activeElement.getAttribute('aria-label'),'Insert 2 by 1 table');d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait();assert.equal(d.querySelector('.docs-insert-panel'),null);
await click([...d.querySelectorAll('.ribbon-body button')].find(x=>x.textContent==='Table'));
await click(d.querySelector('[aria-label="Insert 3 by 2 table"]'));
assert.equal(d.querySelectorAll('.document-editor table').length,2);assert.equal([...d.querySelectorAll('.document-editor table')].at(-1).rows.length,2);
const store=dom.window.Storage.prototype.setItem;dom.window.Storage.prototype.setItem=()=>{throw new dom.window.DOMException('Full','QuotaExceededError')};
await click(d.querySelector('.quick-access [aria-label="Save"]'));assert.ok(d.querySelector('[role="status"]').textContent.includes('storage is full or unavailable'));assert.ok(d.querySelector('.unsaved'));
dom.window.Storage.prototype.setItem=store;
await click(d.querySelector('.quick-access [aria-label="Save"]'));let persisted=dom.window.localStorage.getItem('adigun-rebuild-files');assert.ok(persisted.includes('strong'));
await click([...d.querySelectorAll('.tab-title')].find(x=>x.textContent.includes('Sheets Quick')));docsEngine.commands.insertContent('Background change');await wait();await click(d.querySelector('.quick-access [aria-label="Save"]'));persisted=dom.window.localStorage.getItem('adigun-rebuild-files');assert.ok(JSON.parse(persisted).find(f=>f.kind==='docs').html.includes('Background change'));
await click(d.querySelector('.home-tab'));
await click(d.querySelector('.file-main'));assert.ok(d.querySelector('.slide-canvas'));assert.equal(d.querySelectorAll('.document-tabs>.window-tab').length,3);
await click(d.querySelector('.home-tab'));
await click([...d.querySelectorAll('.file-main')].find(x=>x.textContent.includes('Final Project')));assert.ok(d.querySelector('.pdf-paper'));assert.equal(d.querySelectorAll('.document-tabs>.window-tab').length,4);
await click(d.querySelector('[aria-label="New document"]'));
await click([...d.querySelectorAll('.creation-cards>button')].find(x=>x.textContent.includes('AI Slides')));assert.ok(d.querySelector('.ai-workspace'));assert.equal(d.querySelectorAll('.document-tabs>.window-tab').length,5);
await click([...d.querySelectorAll('.ribbon-menu nav button')][1]);assert.ok(d.querySelector('.ribbon-body'));
await click(d.querySelector('.document-tabs .tab-close'));assert.equal(d.querySelectorAll('.document-tabs>.window-tab').length,4);
const native={format:'adigun-native-preview',version:1,document:{id:'import',name:'Imported.adigun.json',kind:'docs',location:'Local',modified:'Just now',size:'1 KB',starred:false,html:'<h1>Imported content</h1><img src="x" onerror="window.nativeImportExecuted=true"><a href="javascript:alert(1)">Link</a>',cells:{},slides:[{title:'Title',subtitle:'Subtitle',notes:'',theme:'Corporate Blue'}],page:1}};
const input=d.querySelector('[aria-label="Open document file"]');Object.defineProperty(input,'files',{configurable:true,value:[{name:'Imported.adigun.json',text:async()=>JSON.stringify(native)}]});input.dispatchEvent(new dom.window.Event('change',{bubbles:true}));await wait();
assert.equal(d.querySelector('.document-editor h1').textContent,'Imported content');assert.equal(d.querySelector('.document-editor [onerror]'),null);assert.equal((d.querySelector('.document-editor a')?.getAttribute('href')??null),null);
const legacy={...native,document:{...native.document,name:'Legacy formatting.adigun.json',html:'<p><font face="Courier New" size="4" color="#e11d48">First</font><span style="font-family:Arial; font-size:24pt">Second</span></p>'}};
Object.defineProperty(input,'files',{configurable:true,value:[{name:'Legacy.adigun.json',text:async()=>JSON.stringify(legacy)}]});input.dispatchEvent(new dom.window.Event('change',{bubbles:true}));await wait();
const legacyEngine=d.querySelector('.document-editor').editor;legacyEngine.commands.selectAll();await wait();assert.equal(d.querySelector('[aria-label="Font family"]').value,'');assert.equal(d.querySelector('[aria-label="Font size"]').value,'');
legacyEngine.commands.setTextSelection({from:1,to:6});await wait();assert.equal(d.querySelector('[aria-label="Font family"]').value,'Courier New');assert.equal(d.querySelector('[aria-label="Text color"]').value,'#e11d48');
await click(d.querySelector('[aria-label="Grow Font"]'));assert.equal(legacyEngine.getAttributes('textStyle').fontSize,'14pt');assert.equal(d.querySelector('[aria-label="Font size"]').value,'14pt');
legacyEngine.commands.selectAll();await click(d.querySelector('[aria-label="Grow Font"]'));const legacyRuns=legacyEngine.getJSON().content[0].content;assert.equal(legacyRuns[0].marks.find(m=>m.type==='textStyle').attrs.fontSize,'16pt');assert.equal(legacyRuns[1].marks.find(m=>m.type==='textStyle').attrs.fontSize,'26pt');
await click(d.querySelector('.quick-access [aria-label="Save"]'));const migrated=JSON.parse(dom.window.localStorage.getItem('adigun-rebuild-files')).find(f=>f.name==='Legacy formatting.adigun.json');assert.doesNotMatch(migrated.html,/<font\b/i);assert.ok(migrated.html.includes('Courier New'));
const fontPersisted=dom.window.localStorage.getItem('adigun-rebuild-files');
const reopened=new JSDOM('<div id="adigun-suite-root"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/',virtualConsole:vc});
reopened.window.localStorage.setItem('adigun-rebuild-files',fontPersisted);reopened.window.eval(readFileSync(new URL(js,assets),'utf8'));await wait();
const rd=reopened.window.document;[...rd.querySelectorAll('.file-main')].find(x=>x.textContent.includes('Docs Quick')).click();await wait();assert.equal(rd.querySelectorAll('.document-editor table').length,2);assert.ok(rd.querySelector('.document-editor').innerHTML.includes('<strong>This</strong>'));assert.ok(rd.querySelector('.document-editor').textContent.includes('Background change'));assert.equal(rd.querySelector('.document-editor').editor.state.doc.firstChild.attrs.docStyle,'Title');rd.querySelector('.home-tab').click();await wait();[...rd.querySelectorAll('.file-main')].find(x=>x.textContent.includes('Legacy formatting')).click();await wait();const reloadedFontEngine=rd.querySelector('.document-editor').editor;reloadedFontEngine.commands.setTextSelection({from:1,to:6});await wait();assert.equal(rd.querySelector('[aria-label="Font family"]').value,'Courier New');assert.equal(rd.querySelector('[aria-label="Font size"]').value,'16pt');assert.equal(rd.querySelector('.docs-font-controls').dataset.fontControls,'docs-native-formatting');reopened.window.close();
assert.equal(errors.length,0,errors.join('\n'));
console.log('PASS: Home list, own branding, Docs/Sheets/Slides/PDF/AI Slides open identically in shared tabs, budget formula, ribbon switching and non-destructive tab closure. No DOM runtime errors.');dom.window.close();
