import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {sampleMetadataPng,pngChunk} from './tool-metadata.ts';
const dom=new JSDOM('<!doctype html><body></body>',{pretendToBeVisual:true,url:'http://localhost/'});
for(const key of ['window','document','navigator','HTMLElement','Element','Node','Text','DOMParser','MutationObserver','getComputedStyle'] as const){const value=key==='getComputedStyle'?dom.window.getComputedStyle.bind(dom.window):dom.window[key];Object.defineProperty(globalThis,key,{value,configurable:true,writable:true})}
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
const {createDocsEditor}=await import('./docs-engine.ts');
const {captureDocsPicture,insertDocsPicture}=await import('./docs-picture.ts');
after(()=>dom.window.close());
const bytes=sampleMetadataPng();
const url=(value:Uint8Array)=>'data:image/png;base64,'+Buffer.from(value).toString('base64');
const src=url(bytes);
function editorTest(fn:(editor:ReturnType<typeof createDocsEditor>)=>void){const editor=createDocsEditor('<p>Before selected after</p>');try{fn(editor)}finally{editor.destroy()}}
function state(editor:ReturnType<typeof createDocsEditor>){const history=Object.keys(editor.state).filter(key=>key.toLowerCase().includes('history')).map(key=>{const value=(editor.state as unknown as Record<string,{done?:{eventCount:number};undone?:{eventCount:number}}>)[key];return {key,done:value.done?.eventCount,undone:value.undone?.eventCount}});return {json:editor.getJSON(),selection:editor.state.selection.toJSON(),undo:editor.can().undo(),redo:editor.can().redo(),history}}
test('captured selected range is replaced by the exact PNG source and escaped alternative text',()=>editorTest(editor=>{
 editor.commands.setTextSelection({from:8,to:16});const before=editor.getJSON();const snapshot=captureDocsPicture(editor);
 assert.equal(snapshot.editor,editor);assert.equal(snapshot.doc,editor.state.doc);assert.ok(snapshot.selection.eq(editor.state.selection));
 assert.equal(insertDocsPicture(snapshot,src,'Circuit <drawing> & label'),true);
 const images:unknown[]=[];editor.state.doc.descendants(node=>{if(node.type.name==='image')images.push(node.attrs)});
 assert.equal(images.length,1);assert.equal((images[0] as {src:string}).src,src);assert.equal((images[0] as {alt:string}).alt,'Circuit <drawing> & label');assert.ok(!editor.getText().includes('selected'));
 const parsed=new DOMParser().parseFromString(editor.getHTML(),'text/html');assert.equal(parsed.querySelector('img')?.getAttribute('alt'),'Circuit <drawing> & label');assert.equal(parsed.querySelector('drawing'),null);
 assert.equal(editor.commands.undo(),true);assert.deepEqual(editor.getJSON(),before);assert.equal(editor.commands.redo(),true);assert.equal(editor.getJSON().content?.filter(node=>node.type==='image').length,1);
}));
test('picture insertion has one isolated undo entry between surrounding typing',()=>editorTest(editor=>{
 editor.commands.setTextSelection(editor.state.doc.content.size-1);editor.commands.insertContent(' before typing');const before=editor.getJSON();
 assert.equal(insertDocsPicture(captureDocsPicture(editor),src,'Picture'),true);const picture=editor.getJSON();
 editor.commands.insertContent(' after typing');const after=editor.getJSON();
 assert.equal(editor.commands.undo(),true);assert.deepEqual(editor.getJSON(),picture);
 assert.equal(editor.commands.undo(),true);assert.deepEqual(editor.getJSON(),before);
 assert.equal(editor.commands.undo(),true);assert.equal(editor.getText(),'Before selected after');
 assert.equal(editor.commands.redo(),true);assert.deepEqual(editor.getJSON(),before);assert.equal(editor.commands.redo(),true);assert.deepEqual(editor.getJSON(),picture);assert.equal(editor.commands.redo(),true);assert.deepEqual(editor.getJSON(),after);
}));
test('stale content, moved selection and destroyed destinations reject without further mutation/history',()=>{
 editorTest(editor=>{const captured=captureDocsPicture(editor);editor.commands.insertContent('changed');const before=state(editor);assert.throws(()=>insertDocsPicture(captured,src,'x'),/document or selection changed/);assert.deepEqual(state(editor),before)});
 editorTest(editor=>{editor.commands.setTextSelection(1);const captured=captureDocsPicture(editor);editor.commands.setTextSelection(3);const before=state(editor);assert.throws(()=>insertDocsPicture(captured,src,'x'),/document or selection changed/);assert.deepEqual(state(editor),before)});
 const editor=createDocsEditor('<p>Closed</p>'),captured=captureDocsPicture(editor);editor.destroy();assert.throws(()=>insertDocsPicture(captured,src,'x'),/destination was closed/);
 editorTest(editor=>{editor.setEditable(false);assert.throws(()=>captureDocsPicture(editor),/editable document/)});
});
test('malformed PNG source, CRC, size and dimensions are rejected before update/history events',()=>editorTest(editor=>{
 let updates=0,transactions=0;editor.on('update',()=>updates++);editor.on('transaction',()=>transactions++);
 const corrupt=new Uint8Array(bytes);corrupt[corrupt.length-1]^=1;
 const oversizedHeader=bytes.slice(16,29);new DataView(oversizedHeader.buffer,oversizedHeader.byteOffset,oversizedHeader.byteLength).setUint32(0,16_000_001);const header=pngChunk('IHDR',oversizedHeader);const oversizedPixels=new Uint8Array(bytes.length);oversizedPixels.set(bytes.subarray(0,8));oversizedPixels.set(header,8);oversizedPixels.set(bytes.subarray(33),33);
 const invalid=['https://example.test/picture.png','data:image/jpeg;base64,AAAA','data:image/png;base64,%%%','data:image/png;base64,AAAA',src+'\n',url(corrupt),url(oversizedPixels),'data:image/png;base64,'+'A'.repeat(Math.ceil(8*1024*1024/3)*4+4)];
 const before=state(editor);for(const source of invalid){assert.throws(()=>insertDocsPicture(captureDocsPicture(editor),source,'x'),/PNG/);assert.deepEqual(state(editor),before)}
 assert.equal(updates,0);assert.equal(transactions,0);
}));
