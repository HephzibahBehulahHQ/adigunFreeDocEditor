/** Engine/independent-reader fixture, not browser or live evidence. */
import assert from 'node:assert/strict';import {mkdirSync,writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
import {samplePdf} from '../src/pdf-engine.ts';import {addPdfAreaAnnotation} from '../src/pdf-area-annotation.ts';import {addPdfTextMarkup} from '../src/pdf-text-markup.ts';
const out=fileURLToPath(new URL('../work/pdf-squiggly-unit/',import.meta.url));mkdirSync(out,{recursive:true});
const original=await addPdfAreaAnnotation(await samplePdf(),{page:1,kind:'note',color:'Yellow',rect:[50,50,70,70],contents:'Preserve original sticky note'}),copy=new Uint8Array(original);
const underlined=await addPdfTextMarkup(original,{page:1,kind:'underline',color:'Blue',rects:[[60,620,310,632]]});
const result=await addPdfTextMarkup(underlined,{page:1,kind:'squiggly',color:'Blue',rects:[[60,650,250,670],[60,620,310,632]]});assert.deepEqual(original,copy);
writeFileSync(out+'original.pdf',original);writeFileSync(out+'underlined.pdf',underlined);writeFileSync(out+'squiggly.pdf',result);console.log(JSON.stringify({out,actualBinary:true,regions:2,sourceBytesUnchanged:true}));
