import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {zipSync,strToU8} from 'fflate';
import {OfficeZipPackage,officeZipLimits} from './office-package.ts';
function archive(parts:Record<string,string>,level:0|6=6){return zipSync(Object.fromEntries(Object.entries(parts).map(([name,value])=>[name,strToU8(value)])),{level})}
function directory(bytes:Uint8Array){return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(bytes.length-6,true)}
function alterSize(bytes:Uint8Array,size:number){const result=new Uint8Array(bytes),view=new DataView(result.buffer);view.setUint32(directory(result)+24,size,true);view.setUint32(22,size,true);return result}
test('reads CRC-checked XML from an independently authored Python DOCX package',()=>{
 const bytes=readFileSync(new URL('../tests/fixtures/independent-basic.docx',import.meta.url)),packageFile=new OfficeZipPackage(bytes);assert.ok(packageFile.hasPart('[Content_Types].xml'));assert.ok(packageFile.readXmlText('[Content_Types].xml').includes('wordprocessingml.document.main+xml'));assert.ok(packageFile.readXmlText('word/document.xml').includes('Independent DOCX import fixture'));assert.ok(packageFile.readXmlText('word/document.xml').includes('Straße &amp; café'));assert.ok(packageFile.partNames.includes('word/styles.xml'));
});
test('stored and deflated parts return exact UTF-8 bytes without requiring DOM or filesystem extraction',()=>{
 for(const level of [0,6] as const){const pkg=new OfficeZipPackage(archive({'word/document.xml':'<root>Unicode Straße 😀</root>'},level));assert.equal(pkg.readXmlText('word/document.xml'),'<root>Unicode Straße 😀</root>')}
});
test('CRC damage is rejected after decompression, even when both headers agree',()=>{
 const bytes=archive({'part.xml':'<root>Text</root>'}),view=new DataView(bytes.buffer),wrong=(view.getUint32(14,true)^0xFFFFFFFF)>>>0;view.setUint32(14,wrong,true);view.setUint32(directory(bytes)+16,wrong,true);const pkg=new OfficeZipPackage(bytes);assert.throws(()=>pkg.readPart('part.xml'),/CRC/);
});
test('unsafe paths, duplicate names and non-ZIP input are rejected',()=>{
 assert.throws(()=>new OfficeZipPackage(archive({'../bad.xml':'bad'})),/Unsafe/);assert.throws(()=>new OfficeZipPackage(strToU8('not a zip file')),/ZIP/);
 const original=archive({'a.xml':'data'}),start=directory(original),entry=original.slice(start,original.length-22),end=original.slice(-22),view=new DataView(end.buffer);view.setUint16(8,2,true);view.setUint16(10,2,true);view.setUint32(12,entry.length*2,true);const duplicate=new Uint8Array(start+entry.length*2+22);duplicate.set(original.subarray(0,start));duplicate.set(entry,start);duplicate.set(entry,start+entry.length);duplicate.set(end,duplicate.length-22);assert.throws(()=>new OfficeZipPackage(duplicate),/duplicate/);
});
test('declared expansion and part-size limits fail before allocating the declared output',()=>{
 const original=archive({'a.xml':'small'});assert.throws(()=>new OfficeZipPackage(alterSize(original,officeZipLimits.declaredBytes+1)),/declared expansion/);const pkg=new OfficeZipPackage(alterSize(original,officeZipLimits.partBytes+1));assert.throws(()=>pkg.readPart('a.xml'),/exceeds the limit/);
});
test('actual expansion cannot silently exceed a false small directory size',()=>{
 const pkg=new OfficeZipPackage(alterSize(archive({'a.xml':'x'.repeat(10000)}),1));assert.throws(()=>pkg.readPart('a.xml'),/expanded beyond/);
});
test('read budgets count distinct validated parts; returned bytes and input bytes cannot poison cached content',()=>{
 const bytes=archive({'a.xml':'a'.repeat(100),'b.xml':'b'.repeat(100)}),pkg=new OfficeZipPackage(bytes,{partBytes:128,readBytes:150});bytes.fill(0);const first=pkg.readPart('a.xml');first.fill(0);assert.equal(pkg.readXmlText('a.xml'),'a'.repeat(100));assert.throws(()=>pkg.readPart('b.xml'),/cumulative read/);assert.throws(()=>new OfficeZipPackage(archive({'a':'a'}),{partBytes:officeZipLimits.partBytes+1}),/only be reduced/);
});
test('XML doctypes, entity declarations and unsupported encodings are rejected',()=>{
 for(const text of ['<!DOCTYPE x [<!ENTITY a "text">]><x/>','<?xml version="1.0" encoding="iso-8859-1"?><x/>']){const pkg=new OfficeZipPackage(archive({'a.xml':text}));assert.throws(()=>pkg.readXmlText('a.xml'),/unsupported|Unsupported/)}
});
test('encrypted, multi-disk and unsupported-compression packages fail explicitly',()=>{
 for(const change of ['encrypted','disk','compression']){const bytes=archive({'a.xml':'data'}),view=new DataView(bytes.buffer),start=directory(bytes);if(change==='encrypted'){view.setUint16(6,1,true);view.setUint16(start+8,1,true)}else if(change==='disk')view.setUint16(bytes.length-18,1,true);else{view.setUint16(8,99,true);view.setUint16(start+10,99,true)}assert.throws(()=>new OfficeZipPackage(bytes),/Encrypted|Multi-disk|compression/)}
});
test('missing parts and inconsistent headers are not treated as empty documents',()=>{
 const bytes=archive({'a.xml':'data'}),pkg=new OfficeZipPackage(bytes);assert.throws(()=>pkg.readXmlText('missing.xml'),/missing/);new DataView(bytes.buffer).setUint32(18,999,true);assert.throws(()=>new OfficeZipPackage(bytes),/disagree/);
});
test('compressed-size, entry-count and truncated-directory limits are enforced',()=>{
 const bytes=archive({'a':'one','b':'two'});assert.throws(()=>new OfficeZipPackage(bytes,{compressedBytes:20}),/file-size/);assert.throws(()=>new OfficeZipPackage(bytes,{entries:1}),/directory exceeds/);assert.throws(()=>new OfficeZipPackage(bytes.slice(0,-4)),/directory/);
});
test('invalid UTF-8 and conflicting ASCII or UTF-16 declarations cannot become replacement text',()=>{
 for(const value of [new Uint8Array([0xC0,0x80]),new Uint8Array([0xED,0xA0,0x80]),new Uint8Array([0xFF,0xFE,0,0]),strToU8('<?xml version="1.0" encoding="us-ascii"?><x>é</x>')]){const pkg=new OfficeZipPackage(zipSync({'a.xml':value}));assert.throws(()=>pkg.readXmlText('a.xml'),/UTF-8|UTF-16|declaration/)}
});
