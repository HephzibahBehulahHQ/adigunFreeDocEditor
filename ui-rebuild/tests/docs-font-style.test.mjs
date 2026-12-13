import {fileURLToPath} from 'node:url';
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<head><style>.document-editor h1,.document-editor [data-doc-style="Title"],.document-editor [data-doc-style="Heading 1"]{font-weight:700}.document-editor h2,.document-editor [data-doc-style="Heading 2"],.document-editor [data-doc-style="Heading 3"]{font-weight:650}.document-editor strong{font-weight:700}</style></head><body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','DOMParser','MutationObserver','getComputedStyle'])Object.defineProperty(globalThis,key,{value:key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
const {createDocsEditor,runDocsCommand}=await import('../src/docs-engine.ts');
const {captureDocsFontSettings,applyDocsFontSettings,validateDocsFontPatch}=await import('../src/docs-font-settings.ts');
const {readDocsFontStyle}=await import('../src/docs-font-style.ts');
const {readDocsFormat}=await import('../src/docs-format.ts');
const {exportDocsDocx}=await import('../src/docs-docx.ts');const {importDocsDocx}=await import('../src/docs-docx-import.ts');
const {Plugin}=await import('@tiptap/pm/state');const {unzipSync,strFromU8}=await import('fflate');
after(()=>dom.window.close());
const out=fileURLToPath(new URL('../work/docs-font-style/',import.meta.url));
const state=e=>({json:e.getJSON(),undo:e.can().undo(),redo:e.can().redo()});
function withEditor(html,fn){const e=createDocsEditor(html);document.body.appendChild(e.view.dom);try{const result=fn(e);if(result?.then)return result.finally(()=>e.destroy());e.destroy();return result}catch(error){e.destroy();throw error}}
const cases=[['Regular','400','normal',false,false],['Bold','700','normal',true,false],['Italic','400','italic',false,true],['Bold Italic','700','italic',true,true]];
function verifyRun(node,row){const [,weight,slant,bold,italic]=row,attrs=node.marks?.find(m=>m.type==='textStyle')?.attrs;assert.equal(attrs.fontWeight,weight);assert.equal(attrs.fontStyle,slant);assert.equal(!!node.marks?.some(m=>m.type==='bold'),bold);assert.equal(!!node.marks?.some(m=>m.type==='italic'),italic)}
test('all four direct styles replace only selected emphasis and keep marks/paragraph attrs in one undo',()=>{
 for(const row of cases)for(const tag of ['p','h2'])withEditor(('<h2 style="margin-top:6pt;line-height:1.75"><a href="https://example.test"><u><span style="font-family:Arial;font-size:18pt;color:#123456;background-color:#abcdef"><strong><em>Alpha</em></strong></span></u></a> suffix</h2><p>Unchanged</p>').replaceAll('h2',tag),e=>{
  e.commands.setTextSelection({from:2,to:5});const before=e.getJSON();assert.equal(applyDocsFontSettings(captureDocsFontSettings(e),e,{fontStyle:row[0]}),true);const applied=e.getJSON(),p=applied.content[0];assert.deepEqual(p.attrs,before.content[0].attrs);assert.deepEqual(applied.content[1],before.content[1]);assert.equal(p.content[1].text,'lph');verifyRun(p.content[1],row);assert.deepEqual(p.content[0],{...before.content[0].content[0],text:'A'});assert.equal(p.content[1].marks.find(m=>m.type==='textStyle').attrs.fontFamily,'Arial');assert.equal(p.content[1].marks.find(m=>m.type==='textStyle').attrs.fontSize,'18pt');assert.ok(p.content[1].marks.some(m=>m.type==='link'));assert.ok(p.content[1].marks.some(m=>m.type==='underline'));e.commands.undo();assert.deepEqual(e.getJSON(),before);e.commands.redo();assert.deepEqual(e.getJSON(),applied);
 });
});
test('effective reader reports custom650 honestly, exact inherited700 as Bold and mixed runs explicitly',()=>{
 withEditor('<h2>Custom heading</h2>',e=>{e.commands.setTextSelection({from:1,to:7});const format=readDocsFormat(e);assert.equal(format.fontStyle,null);assert.match(format.fontStyleHint,/650/);assert.equal(format.bold,true);applyDocsFontSettings(captureDocsFontSettings(e),e,{fontStyle:'Regular'});assert.equal(readDocsFormat(e).fontStyle,'Regular');assert.equal(readDocsFormat(e).bold,false)});
 withEditor('<p data-doc-style="Title">Title</p>',e=>{e.commands.setTextSelection({from:1,to:6});assert.equal(readDocsFormat(e).fontStyle,'Bold');runDocsCommand(e,'bold');assert.equal(readDocsFormat(e).fontStyle,'Regular');assert.equal(e.isActive('bold'),false)});
 withEditor('<p>Plain <strong>Bold</strong> <em>Italic</em></p>',e=>{e.commands.selectAll();const style=readDocsFontStyle(e);assert.equal(style.fontStyle,null);assert.equal(style.fontStyleHint,'Mixed font styles');assert.equal(style.bold,null);assert.equal(style.italic,null)});
});
test('toolbar and Ctrl+B/I use identical direct transitions rather than contradictory normal/positive marks',()=>withEditor('<h2>Heading</h2>',e=>{
 e.commands.setTextSelection({from:1,to:8});applyDocsFontSettings(captureDocsFontSettings(e),e,{fontStyle:'Regular'});const regular=e.getJSON(),states=[regular];
 for(const [key,label]of [['b','Bold'],['i','Bold Italic'],['b','Italic'],['i','Regular']]){
  e.view.dom.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,code:'Key'+key.toUpperCase(),ctrlKey:true,bubbles:true,cancelable:true}));assert.equal(readDocsFormat(e).fontStyle,label);verifyRun(e.getJSON().content[0].content[0],cases.find(row=>row[0]===label));states.push(e.getJSON());
 }
 for(let i=states.length-2;i>=0;i--){e.commands.undo();assert.deepEqual(e.getJSON(),states[i])}
 e.commands.redo();assert.equal(readDocsFormat(e).fontStyle,'Bold');assert.equal(runDocsCommand(e,'italic'),true);assert.equal(readDocsFormat(e).fontStyle,'Bold Italic');assert.equal(runDocsCommand(e,'bold'),true);assert.equal(readDocsFormat(e).fontStyle,'Italic');assert.equal(runDocsCommand(e,'italic'),true);assert.equal(readDocsFormat(e).fontStyle,'Regular');
}));
test('caret keyboard stored marks retain opposite emphasis/other attrs and govern inserted text',()=>withEditor('<p><span style="font-family:Arial;color:#123456;font-weight:400;font-style:normal">Text</span></p>',e=>{
 e.commands.setTextSelection(3);const before=e.getJSON();for(const key of ['b','i'])e.view.dom.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,ctrlKey:true,bubbles:true,cancelable:true}));assert.deepEqual(e.getJSON(),before);assert.equal(readDocsFontStyle(e).fontStyle,'Bold Italic');e.commands.insertContent('X');const inserted=e.getJSON().content[0].content.find(n=>n.text==='X');verifyRun(inserted,cases[3]);assert.equal(inserted.marks.find(m=>m.type==='textStyle').attrs.fontFamily,'Arial');e.commands.undo();assert.deepEqual(e.getJSON(),before);
}));
test('style combines with existing family/size/color atomically and repeated explicit style preserves redo',()=>withEditor('<p><em>Text</em></p>',e=>{
 e.commands.setTextSelection({from:1,to:5});applyDocsFontSettings(captureDocsFontSettings(e),e,{fontStyle:'Bold',fontFamily:'Georgia',fontSize:'24',color:'#1267ab'});const applied=e.getJSON();verifyRun(applied.content[0].content[0],cases[1]);e.commands.setTextSelection(2);e.commands.insertContent('x');e.commands.undo();e.commands.setTextSelection({from:1,to:5});const before=state(e);assert.equal(before.redo,true);assert.equal(applyDocsFontSettings(captureDocsFontSettings(e),e,{fontStyle:'Bold',fontFamily:'Georgia',fontSize:'24pt',color:'#1267ab'}),false);assert.deepEqual(state(e),before);
}));
test('invalid/custom/unsupported/code/refused and stale snapshots reject atomically',()=>{
 withEditor('<p>Text</p><pre><code>Code</code></pre>',e=>{e.commands.setTextSelection({from:1,to:5});const source=captureDocsFontSettings(e),before=state(e);for(const input of [{fontStyle:'Semibold'},{fontStyle:'bold'},{fontStyle:true},{fontStyle:'Regular',fontSize:'bad'},{fontStyle:'Bold',italic:true}]){assert.throws(()=>applyDocsFontSettings(source,e,input));assert.deepEqual(state(e),before)}assert.deepEqual(validateDocsFontPatch({fontStyle:'Bold Italic'}),{fontStyle:'Bold Italic'});e.commands.setTextSelection({from:1,to:e.state.doc.content.size-1});const mixed=state(e);assert.throws(()=>applyDocsFontSettings(captureDocsFontSettings(e),e,{fontStyle:'Regular'}),/cannot accept/);assert.deepEqual(state(e),mixed);});
 withEditor('<p>Text</p>',e=>{e.commands.setTextSelection({from:1,to:5});const source=captureDocsFontSettings(e);e.registerPlugin(new Plugin({filterTransaction:tr=>!tr.docChanged}));const before=state(e);assert.throws(()=>applyDocsFontSettings(source,e,{fontStyle:'Bold Italic'}),/refused/);assert.deepEqual(state(e),before);});
 withEditor('<p>Text</p>',e=>{e.commands.setTextSelection({from:1,to:5});const source=captureDocsFontSettings(e);e.commands.setTextSelection(2);e.commands.setTextSelection({from:1,to:5});const before=state(e);assert.throws(()=>applyDocsFontSettings(source,e,{fontStyle:'Regular'}),/changed/);assert.deepEqual(state(e),before)});
});
test('all styles retain direct positive/negative attributes across native HTML and DOCX heading runs',async()=>withEditor(cases.map(row=>'<h2>'+row[0]+'</h2>').join(''),async e=>{
 let position=1;for(const row of cases){e.commands.setTextSelection({from:position,to:position+row[0].length});applyDocsFontSettings(captureDocsFontSettings(e),e,{fontStyle:row[0]});position+=row[0].length+2}
 const html=e.getHTML(),native=createDocsEditor(html);try{assert.equal(native.getHTML(),html);for(let i=0;i<cases.length;i++)verifyRun(native.getJSON().content[i].content[0],cases[i]);const bytes=await exportDocsDocx(e),xml=strFromU8(unzipSync(bytes)['word/document.xml']);assert.match(xml,/<w:b w:val="0"\/>/);assert.match(xml,/<w:i w:val="0"\/>/);mkdirSync(out,{recursive:true});writeFileSync(out+'font-styles.docx',bytes);const reopened=createDocsEditor(importDocsDocx(bytes).html);try{for(let i=0;i<cases.length;i++)verifyRun(reopened.getJSON().content[i].content[0],cases[i]);assert.equal(importDocsDocx(bytes).warnings.some(w=>/negative font-style/.test(w)),false)}finally{reopened.destroy()}}finally{native.destroy()}
}));
test('conflicting direct-negative and positive semantic marks are refused by DOCX writer',async()=>withEditor('<p>Text</p>',async e=>{
 e.commands.setTextSelection({from:1,to:5});e.view.dispatch(e.state.tr.addMark(1,5,e.schema.marks.italic.create()).addMark(1,5,e.schema.marks.textStyle.create({fontStyle:'normal'})));await assert.rejects(async()=>exportDocsDocx(e),/conflicting italic/);
}));

test('Regular inside a bold table header persists a negative Word bold override',async()=>withEditor('<table><tbody><tr><th><p><strong>Header</strong></p></th></tr></tbody></table><p>Tail</p>',async e=>{
 let position;e.state.doc.descendants((node,offset)=>{if(node.isText&&node.text==='Header')position=offset});e.commands.setTextSelection({from:position,to:position+6});applyDocsFontSettings(captureDocsFontSettings(e),e,{fontStyle:'Regular'});const cell=e.getJSON().content[0].content[0].content[0];verifyRun(cell.content[0].content[0],cases[0]);const bytes=await exportDocsDocx(e),xml=strFromU8(unzipSync(bytes)['word/document.xml']);assert.match(xml,/<w:b w:val="0"\/>/);const reopened=createDocsEditor(importDocsDocx(bytes).html);try{verifyRun(reopened.getJSON().content[0].content[0].content[0].content[0].content[0],cases[0]);assert.equal(reopened.getJSON().content.at(-1).content[0].text,'Tail')}finally{reopened.destroy()}
}));
