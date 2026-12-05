import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {decodeCodePng} from './decode-code.mjs';
const work=new URL('../work/browser/',import.meta.url),read=name=>readFileSync(new URL(name,work));
assert.equal(decodeCodePng(read('codes-url.png')),'https://example.com/adigun?mode=qr');
assert.equal(decodeCodePng(read('codes-url-svg-raster.png')),'https://example.com/adigun?mode=qr');
assert.equal(decodeCodePng(read('codes-text.png')),'Hello 世界 — editable content');
assert.equal(decodeCodePng(read('codes-wifi.png')),'WIFI:T:WPA;S:Lab\\;A\\:1;P:Example\\;password;H:true;;');
assert.match(decodeCodePng(read('codes-contact.png')),/FN:Üna Example/);
assert.equal(decodeCodePng(read('codes-file.png')),'File content — 世界');
assert.equal(decodeCodePng(read('codes-code128.png'),'barcode'),'DOC-2026-001');
assert.equal(decodeCodePng(read('codes-code128-svg-raster.png'),'barcode'),'DOC-2026-001');
assert.equal(decodeCodePng(read('codes-ean13.png'),'barcode'),'5901234123457');
assert.equal(decodeCodePng(read('codes-ean13-svg-raster.png'),'barcode'),'5901234123457');
for(const name of ['codes-url.svg','codes-code128.svg','codes-ean13.svg']){const parsed=new JSDOM(read(name).toString('utf8'),{contentType:'image/svg+xml'});assert.equal(parsed.window.document.documentElement.localName,'svg');assert.equal(parsed.window.document.querySelectorAll('script,image,foreignObject,a').length,0);parsed.window.close()}
console.log('PASS: independent QR/barcode decoders read actual PNG/SVG raster downloads; standalone SVG XML has no active or remote elements.');
