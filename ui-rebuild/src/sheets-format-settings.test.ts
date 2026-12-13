import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SheetHistory} from './sheets-history.ts';
import {patchSheetFormats,type SheetFormats} from './sheets-format.ts';
import {captureSheetFormatSettings,assertSheetFormatSettings,effectiveSheetSettingsPatch,applySheetFormatSettings,sheetSettingsPatchFromDraft,type SheetFormatSettingsContext,type SheetFormatSettingsBinding,type SheetSettingsPatch} from './sheets-format-settings.ts';
const initial:SheetFormats={A1:{bold:true,fontFamily:'Arial',fontSize:10,color:'#123456',numberFormat:'Number',decimals:3},B1:{bold:false,fontFamily:'Arial',fontSize:12,color:'#654321',fill:'#ABCDEF'},Z100:{italic:true}};
function fixture(){let identity=1;const range={anchor:'A1',focus:'B1'},history=new SheetHistory({A1:'00123',B1:'=1+2',Z100:'Untouched'},{},initial),calls:SheetSettingsPatch[]=[];let allowed=true;
 const binding:SheetFormatSettingsBinding={capture:()=>allowed?{identity,range,formats:history.formats}:undefined,apply:(captured,patch)=>{if(!allowed||captured!==identity)return false;calls.push(patch);return !!history.replaceFormats(patchSheetFormats(history.formats,range,patch),history.metadata)}};
 return {binding,history,calls,range,change:()=>identity++,block:()=>{allowed=false},allow:()=>{allowed=true}};
}
test('selected rectangle captures mixed and absent state without creating direct defaults',()=>{
 const f=fixture(),before=JSON.stringify(f.history.formats),snapshot=captureSheetFormatSettings(f.binding);
 assert.equal(snapshot.values.fontFamily,'Arial');assert.equal(snapshot.values.fontSize,null);assert.equal(snapshot.values.bold,null);assert.equal(snapshot.values.italic,undefined);assert.equal(snapshot.values.color,null);assert.equal(snapshot.values.fill,null);assert.equal(JSON.stringify(f.history.formats),before);
 const inherited:SheetFormatSettingsBinding={...f.binding,capture:()=>({...f.binding.capture()!,effectiveFormats:{A1:{bold:true},B1:{bold:true}}})};
 assert.equal(captureSheetFormatSettings(inherited).values.bold,true);assert.equal(captureSheetFormatSettings(inherited).values.fontFamily,undefined);assert.equal(JSON.stringify(f.history.formats),before);
});
test('Font and Fill apply as one history step, preserving raw values, unrelated formats and other cells',()=>{
 const f=fixture(),originalCells=f.history.cells,snapshot=captureSheetFormatSettings(f.binding),before=f.history.formats;
 assert.equal(applySheetFormatSettings(snapshot,f.binding,sheetSettingsPatchFromDraft({fontFamily:'Georgia',fontSize:'18.5',bold:false,italic:true,underline:true,color:'#AABBCC',fill:'#FEDCBA'})),true);
 assert.equal(f.calls.length,1);assert.deepEqual(f.history.cells,originalCells);for(const key of ['A1','B1']){assert.equal(f.history.formats[key].fontSize,18.5);assert.equal(f.history.formats[key].fontFamily,'Georgia');assert.equal(f.history.formats[key].bold,false);assert.equal(f.history.formats[key].color,'#AABBCC');}
 assert.equal(f.history.formats.A1.numberFormat,'Number');assert.equal(f.history.formats.A1.decimals,3);assert.deepEqual(f.history.formats.Z100,before.Z100);
 assert.ok(f.history.undo());assert.deepEqual(f.history.formats,before);assert.equal(f.history.canUndo,false);assert.ok(f.history.redo());assert.equal(f.history.formats.B1.fill,'#FEDCBA');
});
test('No Fill removes only selected direct fills, and repeated no-op preserves redo',()=>{
 const f=fixture(),snapshot=captureSheetFormatSettings(f.binding);assert.equal(applySheetFormatSettings(snapshot,f.binding,{fill:null}),true);assert.equal(f.history.formats.B1.fill,undefined);assert.equal(f.history.formats.A1.fontFamily,'Arial');f.history.undo();const again=captureSheetFormatSettings(f.binding),before=JSON.stringify(f.history.formats);assert.deepEqual(effectiveSheetSettingsPatch(again,{fontFamily:'Arial'}),{});assert.equal(applySheetFormatSettings(again,f.binding,{fontFamily:'Arial'}),false);assert.equal(f.history.canRedo,true);assert.equal(JSON.stringify(f.history.formats),before);
});
test('invalid and unsupported patches refuse atomically before the parent transaction',()=>{
 const f=fixture(),snapshot=captureSheetFormatSettings(f.binding),before=JSON.stringify(f.history.formats);
 for(const patch of [{fontSize:0},{fontSize:201},{fontSize:12.1},{color:'red'},{fontFamily:'Unknown'},{align:'center'},{bold:true,border:'double'}])assert.throws(()=>applySheetFormatSettings(snapshot,f.binding,patch as SheetSettingsPatch));
 const getter=Object.defineProperty({},'fontSize',{enumerable:true,get(){throw Error('getter ran')}});assert.throws(()=>effectiveSheetSettingsPatch(snapshot,getter),/Unsupported/);
 for(const size of ['1e2','-2','NaN','Infinity',' 12'])assert.throws(()=>sheetSettingsPatchFromDraft({fontSize:size}));assert.equal(f.calls.length,0);assert.equal(JSON.stringify(f.history.formats),before);assert.equal(f.history.canUndo,false);
});
test('changed selection, worksheet revision and access refuse stale or programmatic Apply',()=>{
 for(const kind of ['range','identity','formats','access']){const f=fixture(),snapshot=captureSheetFormatSettings(f.binding);if(kind==='range')f.range.focus='A2';if(kind==='identity')f.change();if(kind==='formats')f.history.replaceFormats({...f.history.formats,A1:{italic:true}});if(kind==='access')f.block();assert.throws(()=>applySheetFormatSettings(snapshot,f.binding,{fontSize:20}),/changed/);assert.equal(f.calls.length,0);}
 const f=fixture(),snapshot=captureSheetFormatSettings(f.binding);f.change();f.change();assert.throws(()=>assertSheetFormatSettings(snapshot,f.binding));
});
test('a last-instant parent refusal never reports success',()=>{
 const f=fixture(),snapshot=captureSheetFormatSettings(f.binding),binding={...f.binding,apply:()=>false};assert.equal(applySheetFormatSettings(snapshot,binding,{fontSize:20}),false);assert.equal(f.history.canUndo,false);
});
test('default reset is explicit and never writes displayed effective seeds',()=>{
 const f=fixture(),binding:SheetFormatSettingsBinding={...f.binding,capture:()=>({...f.binding.capture()!,effectiveFormats:{A1:{bold:true,fontFamily:'Georgia'},B1:{bold:true,fontFamily:'Georgia'}}})},snapshot=captureSheetFormatSettings(binding);
 assert.equal(applySheetFormatSettings(snapshot,binding,sheetSettingsPatchFromDraft({fontFamily:''})),true);assert.equal(f.history.formats.A1.fontFamily,undefined);assert.equal(f.history.formats.B1.fontFamily,undefined);assert.equal(f.history.formats.A1.bold,true);assert.equal(f.history.formats.B1.bold,false);
});
test('typed workbook formatting keeps source caches/codes/types, and Undo restores exact workbook',async()=>{
 const {readFileSync}=await import('node:fs'),{JSDOM}=await import('jsdom');Object.assign(globalThis,{DOMParser:new JSDOM('').window.DOMParser});
 const {importSheetXlsx}=await import('./sheets-xlsx.ts'),{publishSheetWorkbook}=await import('./sheets-publish-workbook.ts');
 const saved=importSheetXlsx(new Uint8Array(readFileSync(new URL('../tests/fixtures/independent-format-cache.xlsx',import.meta.url))));saved.activeSheet=0;const worksheet=saved.worksheets[0],history=new SheetHistory(worksheet.cells,{},worksheet.cellFormats,{cellTypes:worksheet.cellTypes,formulaCaches:worksheet.formulaCaches,formatCodes:worksheet.formatCodes});let current=saved;
 const binding:SheetFormatSettingsBinding={capture:()=>({identity:1,range:{anchor:'A1',focus:'B2'},formats:history.formats}),apply:(_identity,patch)=>{const next=history.replaceFormats(patchSheetFormats(history.formats,{anchor:'A1',focus:'B2'},patch),history.metadata);if(!next)return false;current=publishSheetWorkbook(current,next.cells,next.formats,next.metadata!);return true}};
 assert.equal(applySheetFormatSettings(captureSheetFormatSettings(binding),binding,{fontSize:18.5,fill:'#ABCDEF'}),true);
 assert.deepEqual(current.worksheets.map(sheet=>sheet.formulaCaches),saved.worksheets.map(sheet=>sheet.formulaCaches));assert.deepEqual(current.worksheets[0].cellTypes,worksheet.cellTypes);assert.deepEqual(current.worksheets[0].formatCodes,worksheet.formatCodes);assert.deepEqual(current.worksheets[0].cells,worksheet.cells);
 const undone=history.undo()!;assert.deepEqual(publishSheetWorkbook(current,undone.cells,undone.formats,undone.metadata!),saved);
});
