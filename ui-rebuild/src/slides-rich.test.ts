import test from 'node:test';
import assert from 'node:assert/strict';
import {isSlideRich,plainSlideRich,slideRichText} from './slides-rich.ts';
import {isFileDoc,makeDoc} from './model.ts';
import {SlideHistory} from './slides-history.ts';
import {exportSlidesPptx} from './slides-pptx.ts';
import {unzipSync,strFromU8} from 'fflate';
test('native rich text validates marks, bounds and consistent plain mirrors',()=>{
 const doc=makeDoc('slides',undefined,true),rich=plainSlideRich('Hello\n世界');rich.content[0].content![0]={type:'text',text:'Hello',marks:[{type:'bold'},{type:'textStyle',attrs:{fontSize:'24pt',color:'#123456',fontFamily:'Arial'}}]};doc.slides[0]={...doc.slides[0],title:slideRichText(rich),titleRich:rich};assert.equal(isFileDoc(doc),true);
 for(const attrs of [{fontSize:'999pt'},{fontFamily:'url(javascript:bad)'},{color:'red'},{onerror:'bad'}]){const bad=structuredClone(rich);bad.content[0].content![0]={type:'text',text:'Hello',marks:[{type:'textStyle',attrs}]};assert.equal(isSlideRich(bad),false)}
 const nullMark=plainSlideRich('Bad');(nullMark.content[0].content![0] as {marks:unknown[]}).marks=[null];assert.equal(isSlideRich(nullMark),false);
 assert.equal(isSlideRich({...rich,content:Array(1025).fill({type:'paragraph'})}),false);doc.slides[0].title='Mismatch';assert.equal(isFileDoc(doc),false);
});
test('rich history deep snapshots are isolated and undo/redo retain formatting',()=>{
 const doc=makeDoc('slides',undefined,true),h=new SlideHistory(doc.slides),rich=plainSlideRich('Hello');rich.content[0].content![0]={type:'text',text:'Hello',marks:[{type:'bold'}]};h.replace([{...doc.slides[0],title:'Hello',titleRich:rich}],0,'0:title');rich.content[0].content!.pop();assert.equal(h.slides[0].titleRich!.content[0].content!.length,1);assert.throws(()=>h.slides[0].titleRich!.content.pop(),TypeError);assert.equal(h.undo()!.slides[0].titleRich,undefined);assert.equal(h.redo()!.slides[0].titleRich!.content[0].content![0].type,'text');
});
test('PPTX writes genuine rich runs and refuses inconsistent native text',async()=>{
 const doc=makeDoc('slides',undefined,true),rich=plainSlideRich('Hello world');rich.content[0].content=[{type:'text',text:'Hello',marks:[{type:'bold'},{type:'italic'},{type:'underline'},{type:'textStyle',attrs:{fontFamily:'Arial',fontSize:'24pt',color:'#123456'}},{type:'highlight',attrs:{color:'#ffff00'}}]},{type:'text',text:' world',marks:[{type:'subscript'}]}];doc.slides[0]={...doc.slides[0],title:'Hello world',titleRich:rich};const zip=unzipSync(await exportSlidesPptx(doc)),xml=strFromU8(zip['ppt/slides/slide1.xml']);for(const pattern of [/sz="2400"/,/b="1"/,/i="1"/,/u="sng"/,/123456/,/Arial/,/FFFF00/i,/baseline="-40000"/])assert.match(xml,pattern);const plainRun=[...xml.matchAll(/<a:r>[\s\S]*?<\/a:r>/g)].map(m=>m[0]).find(r=>r.includes('<a:t> world</a:t>'));assert.ok(plainRun);assert.doesNotMatch(plainRun,/b="1"/);doc.slides[0].title='Mismatch';await assert.rejects(exportSlidesPptx(doc),/inconsistent/);
});

test('paragraph alignment validates strictly and exports one Office paragraph per source paragraph',async()=>{
 const doc=makeDoc('slides',undefined,true),rich=plainSlideRich('Left\nCentered\nRight\nJustified\n');
 const alignments=['left','center','right','justify','left'] as const;rich.content.forEach((p,i)=>{p.attrs={textAlign:alignments[i]}});
 rich.content[1].content=[{type:'text',text:'Cen',marks:[{type:'bold'}]},{type:'text',text:'tered'}];
 doc.slides[0]={...doc.slides[0],subtitle:slideRichText(rich),subtitleRich:rich};assert.equal(isFileDoc(doc),true);
 for(const attrs of [{textAlign:'invalid'},{textAlign:'left',onclick:'bad'},null]){const bad=structuredClone(rich);(bad.content[0] as unknown as {attrs:unknown}).attrs=attrs;assert.equal(isSlideRich(bad),false)}
 const xml=strFromU8(unzipSync(await exportSlidesPptx(doc))['ppt/slides/slide1.xml']);const shape=xml.split('<p:sp>')[4];assert.ok(shape);const paragraphs=[...shape.matchAll(/<a:p>[\s\S]*?<\/a:p>/g)].map(m=>m[0]);assert.equal(paragraphs.length,5);assert.deepEqual(paragraphs.map(p=>/algn="([^"]+)"/.exec(p)?.[1]),['l','ctr','r','just','l']);for(const p of paragraphs)assert.equal((p.match(/<a:pPr[\s>]/g)??[]).length,1);assert.match(paragraphs[1],/Cen/);assert.match(paragraphs[1],/tered/);
});

test('PPTX rich-record budget refuses excessive XML expansion before producing a package',async()=>{
 const doc=makeDoc('slides',undefined,true),rich=plainSlideRich('x\n'.repeat(256));doc.slides=Array.from({length:33},()=>({...doc.slides[0],subtitle:slideRichText(rich),subtitleRich:rich}));const before=JSON.stringify(doc);await assert.rejects(exportSlidesPptx(doc),/16384 rich paragraph\/run/);assert.equal(JSON.stringify(doc),before);
});
