import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {zipSync,strToU8} from 'fflate';
import PptxGenJS from 'pptxgenjs';
import {makePptxSource,decodePptxSource,isPptxSource,assertPptxSourceBytes,pptxSourceLimits} from './pptx-source.ts';
const dom=new JSDOM('');Object.defineProperty(globalThis,'DOMParser',{value:dom.window.DOMParser,configurable:true});after(()=>dom.window.close());
const relNamespace='http://schemas.openxmlformats.org/package/2006/relationships',officeRel='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument',contentNamespace='http://schemas.openxmlformats.org/package/2006/content-types',presentationNamespace='http://schemas.openxmlformats.org/presentationml/2006/main',mainType='application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml';
function fixture(options:{path?:string;target?:string;mode?:string;type?:string;presentation?:string;relations?:string;types?:string;extra?:Record<string,Uint8Array>}={}){const path=options.path??'ppt/presentation.xml';return zipSync({'_rels/.rels':strToU8(options.relations??`<Relationships xmlns="${relNamespace}"><Relationship Id="rId1" Type="${officeRel}" Target="${options.target??path}"${options.mode?` TargetMode="${options.mode}"`:''}/></Relationships>`),'[Content_Types].xml':strToU8(options.types??`<Types xmlns="${contentNamespace}"><Override PartName="/${path}" ContentType="${options.type??mainType}"/></Types>`),[path]:strToU8(options.presentation??`<p:presentation xmlns:p="${presentationNamespace}"/>`),...options.extra},{level:0})}
const deck=new PptxGenJS();deck.addSlide().addText('Original presentation — Straße',{x:1,y:1,w:6,h:1});const generated=await deck.write({outputType:'uint8array'});const genuine=generated instanceof Uint8Array?generated:new Uint8Array(generated as ArrayBuffer);
test('genuine PPTX survives byte-identical source and native JSON roundtrip',()=>{
 const source=makePptxSource(genuine,'My original presentation.pptx');assert.equal(source.byteLength,genuine.length);assert.equal(isPptxSource(source),true);assert.deepEqual(decodePptxSource(source),genuine);
 const native=JSON.parse(JSON.stringify({format:'adigun-native-preview',version:1,document:{pptxSource:source}}));assert.equal(isPptxSource(native.document.pptxSource),true);assert.deepEqual(decodePptxSource(native.document.pptxSource),genuine);
});
test('unknown original parts and custom presentation paths are retained without decompression or rewriting',()=>{
 const original=fixture({path:'custom/deck.xml',extra:{'custom/unsupported.bin':Uint8Array.from({length:256},(_,i)=>i)}}),copy=original.slice(),source=makePptxSource(original,'Deck.pptx');original.fill(0);assert.deepEqual(decodePptxSource(source),copy);
});
test('retention rejects non-PPTX/macro/template packages, external or ambiguous main relationships and damaged identity XML',()=>{
 const bad=[fixture({mode:'Bogus'}),fixture({mode:'external'}),fixture({type:'application/vnd.ms-powerpoint.presentation.macroEnabled.main+xml'}),fixture({type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'}),fixture({mode:'External',target:'https://example.test/deck.xml'}),fixture({target:'https://example.test/deck.xml'}),fixture({target:'ppt%2fpresentation.xml'}),fixture({presentation:'<broken>'}),fixture({presentation:'<!DOCTYPE p [<!ENTITY x "x">]><p:presentation xmlns:p="'+presentationNamespace+'"/>'}),fixture({presentation:'<document xmlns="'+presentationNamespace+'"/>'}),fixture({relations:`<Relationships xmlns="${relNamespace}"><Relationship Id="a" Type="${officeRel}" Target="ppt/presentation.xml"/><Relationship Id="b" Type="${officeRel}" Target="ppt/presentation.xml"/></Relationships>`})];
 for(const bytes of bad)assert.throws(()=>assertPptxSourceBytes(bytes));assert.throws(()=>assertPptxSourceBytes(strToU8('not a PowerPoint ZIP')));
});
test('identity XML CRC damage is rejected before trusting native source metadata',()=>{
 const bytes=fixture(),corrupt=bytes.slice();const needle=strToU8('<Relationships');let at=-1;for(let i=0;i<corrupt.length-needle.length;i++)if(needle.every((v,j)=>corrupt[i+j]===v)){at=i;break}assert.ok(at>=0);corrupt[at+1]^=1;assert.throws(()=>makePptxSource(corrupt,'Broken.pptx'),/CRC/);
});
test('strict native metadata and canonical base64 are required without mutating input',()=>{
 const source=makePptxSource(genuine,'Original.pptx');for(const patch of [{format:'other'}, {sourceName:''},{sourceName:'x'.repeat(1025)},{sourceName:'bad\0name.pptx'},{sourceName:42},{byteLength:source.byteLength+1},{byteLength:0},{data:source.data+'\n'},{data:'%%%%'},{data:source.data.slice(4)}]){const value={...source,...patch},before=JSON.stringify(value);assert.equal(isPptxSource(value),false);assert.equal(JSON.stringify(value),before);assert.throws(()=>decodePptxSource(value as typeof source));}
 assert.equal(isPptxSource(null),false);assert.equal(isPptxSource([]),false);
 let padded=makePptxSource(fixture(),'Padded.pptx');for(let n=1;!padded.data.endsWith('=')&&n<4;n++)padded=makePptxSource(fixture({extra:{'unused.bin':new Uint8Array(n)}}),'Padded.pptx');assert.ok(padded.data.endsWith('='));const position=padded.data.length-(padded.data.endsWith('==')?3:2),alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',index=alphabet.indexOf(padded.data[position]),noncanonical={...padded,data:padded.data.slice(0,position)+alphabet[index|1]+padded.data.slice(position+1)};assert.equal(isPptxSource(noncanonical),false);
});
test('input and decoded-native budgets reject oversized bytes before ZIP parsing',()=>{
 assert.throws(()=>makePptxSource(new Uint8Array(pptxSourceLimits.bytes+1),'Large.pptx'),/16 MiB/);const source=makePptxSource(genuine,'Original.pptx');assert.equal(isPptxSource({...source,byteLength:pptxSourceLimits.bytes+1}),false);assert.throws(()=>makePptxSource(genuine,' '),/filename/);
});
