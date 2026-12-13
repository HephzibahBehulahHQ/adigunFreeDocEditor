import {sheetGridLimits,sheetStorageLimits,sheetBoundsLabel} from './sheets-limits.ts';
import {normalizeSheetFormats,patchSheetFormats,formatSheetDisplay,type SheetFormats,type SheetFormatPatch,type SheetCellFormat} from './sheets-format.ts';
import {validSheetXmlText,type SheetCellType} from './sheets-workbook.ts';
import type {WorkbookCellDisplay} from './sheets-workbook-display.ts';
import {sheetCell,sheetBounds,type SheetRange} from './sheets-selection.ts';
export const sheetSettingsFields=['fontFamily','fontSize','bold','italic','underline','color','fill','align','numberFormat','decimals'] as const;
export type SheetSettingsField=typeof sheetSettingsFields[number];
export type SheetSettingsPatch=Pick<SheetFormatPatch,SheetSettingsField>;
export type SheetNumberMode='General'|'Number'|'Percentage';
export type SheetNumberContext={worksheetId:string;cellTypes:Record<string,SheetCellType>;formatCodes:Record<string,string>;preview:WorkbookCellDisplay};
export type SheetNumberState={eligible:boolean;reason?:string;current:SheetNumberMode|'Currency'|'retained'|'mixed';decimals?:number|null;code?:string;preview:WorkbookCellDisplay};
export type SheetFormatSettingsContext={identity:unknown;range:SheetRange;formats:SheetFormats;effectiveFormats?:SheetFormats;number?:SheetNumberContext};
export type SheetFormatSettingsBinding={capture:()=>SheetFormatSettingsContext|undefined;apply:(identity:unknown,patch:SheetSettingsPatch)=>boolean};
export type SheetSettingsValues={[K in SheetSettingsField]:SheetCellFormat[K]|null|undefined}&{borderSides?:number|null};
export type SheetFormatSettingsSnapshot={identity:unknown;range:SheetRange;formats:SheetFormats;signature:string;values:SheetSettingsValues;number?:SheetNumberContext;numberSignature:string;numberState?:SheetNumberState};
function selected(range:SheetRange){const bounds=sheetBounds(range),keys:string[]=[];for(let row=bounds.top;row<=bounds.bottom;row++)for(let col=bounds.left;col<=bounds.right;col++)keys.push(String.fromCharCode(65+col)+row);return keys;}
function dataRecord(value:unknown,label:string):Record<string,unknown>{
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value))||Object.getOwnPropertySymbols(value).length)throw Error('Invalid '+label+'.');
 const result:Record<string,unknown>=Object.create(null);for(const [key,descriptor]of Object.entries(Object.getOwnPropertyDescriptors(value))){if(!descriptor.enumerable||!Object.hasOwn(descriptor,'value'))throw Error('Invalid '+label+'.');result[key]=descriptor.value}return result;
}
function numberContext(value:unknown):SheetNumberContext|undefined{
 if(value===undefined)return;const raw=dataRecord(value,'number-format context');if(Object.keys(raw).some(key=>!['worksheetId','cellTypes','formatCodes','preview'].includes(key)))throw Error('Invalid number-format context.');
 if(typeof raw.worksheetId!=='string'||!raw.worksheetId.length||raw.worksheetId.length>64||!validSheetXmlText(raw.worksheetId))throw Error('Invalid worksheet identity.');
 const types=dataRecord(raw.cellTypes,'cell types'),codes=dataRecord(raw.formatCodes,'format codes'),cellTypes:Record<string,SheetCellType>=Object.create(null),formatCodes:Record<string,string>=Object.create(null);let bytes=0;
 if(Object.keys(types).length>sheetGridLimits.storedCells||Object.keys(codes).length>sheetGridLimits.storedCells)throw Error('Number-format metadata exceeds '+sheetBoundsLabel+'.');
 for(const key of Object.keys(types).sort()){if(!sheetCell(key)||typeof types[key]!=='string'||!['string','number','boolean','error','date','formula'].includes(types[key] as string))throw Error('Invalid cell type.');cellTypes[key]=types[key] as SheetCellType;}
 for(const key of Object.keys(codes).sort()){const code=codes[key];if(!sheetCell(key)||typeof code!=='string'||code.length>sheetStorageLimits.formatCodeUnits||!validSheetXmlText(code))throw Error('Invalid retained format code.');bytes+=new TextEncoder().encode(code).length;if(bytes>sheetStorageLimits.formatBytes)throw Error('Retained format codes exceed the budget.');formatCodes[key]=code;}
 const preview=dataRecord(raw.preview,'number preview');if(Object.keys(preview).some(key=>!['value','source','reason','numericValue','resultType'].includes(key))||typeof preview.value!=='string'||preview.value.length>sheetStorageLimits.cellUnits||!validSheetXmlText(preview.value)||typeof preview.source!=='string'||!['literal','cached','calculated','unavailable'].includes(preview.source)||preview.resultType!==undefined&&(typeof preview.resultType!=='string'||!['number','string','boolean','blank','error'].includes(preview.resultType))||preview.reason!==undefined&&(typeof preview.reason!=='string'||preview.reason.length>500||!validSheetXmlText(preview.reason)))throw Error('Invalid number preview.');
 if(preview.resultType==='number'?(typeof preview.numericValue!=='number'||!Number.isFinite(preview.numericValue)):preview.numericValue!==undefined)throw Error('Invalid numeric preview.');
 return {worksheetId:raw.worksheetId,cellTypes,formatCodes,preview:{value:preview.value,source:preview.source as WorkbookCellDisplay['source'],...(preview.resultType!==undefined?{resultType:preview.resultType as WorkbookCellDisplay['resultType']}:{}),...(preview.numericValue!==undefined?{numericValue:preview.numericValue as number}:{}),...(preview.reason!==undefined?{reason:preview.reason as string}:{})}};
}
const effectiveDecimals=(format:SheetCellFormat)=>format.decimals??(format.numberFormat==='Percentage'?0:2);
function numberState(number:SheetNumberContext|undefined,formats:SheetFormats,range:SheetRange):SheetNumberState|undefined{
 if(!number)return;const keys=selected(range),states=keys.map(key=>Object.hasOwn(number.formatCodes,key)?{current:'retained' as const,code:number.formatCodes[key]}:{current:formats[key]?.numberFormat??'General',...(formats[key]?.numberFormat&&formats[key]?.numberFormat!=='General'?{decimals:effectiveDecimals(formats[key])}:{})});
 const first=states[0],sameMode=states.every(state=>state.current===first.current),sameCode=states.every(state=>('code'in state?state.code:undefined)===('code'in first?first.code:undefined)),hasDate=keys.some(key=>number.cellTypes[key]==='date');
 const current=sameMode&&sameCode?first.current:'mixed';const decimals=current==='Number'||current==='Percentage'||current==='Currency'?states.every(state=>('decimals'in state?state.decimals:undefined)===('decimals'in first?first.decimals:undefined))?('decimals'in first?first.decimals:undefined):null:undefined;
 return {eligible:!hasDate,...(hasDate?{reason:'Select cells without date values to change these number formats.'}:{}),current,...(decimals!==undefined?{decimals}:{}),...(current==='retained'&&'code'in first?{code:first.code}:{}),preview:number.preview};
}
function assertNumberPatch(patch:SheetSettingsPatch){
 if(!Object.hasOwn(patch,'numberFormat')||!Object.hasOwn(patch,'decimals')||typeof patch.numberFormat!=='string'||!['General','Number','Percentage'].includes(patch.numberFormat))throw Error('Choose General, Number or Percentage with its decimal setting.');
 if(patch.numberFormat==='General'?patch.decimals!==null:typeof patch.decimals!=='number'||!Number.isInteger(patch.decimals)||patch.decimals<0||patch.decimals>10)throw Error('Enter decimal places from 0 to 10.');
}
function numericIntent(snapshot:SheetFormatSettingsSnapshot,patch:SheetSettingsPatch){
 const requested=Object.hasOwn(patch,'numberFormat')||Object.hasOwn(patch,'decimals');if(!requested)return false;
 if(!snapshot.number||!snapshot.numberState?.eligible)throw Error(snapshot.numberState?.reason??'Open an Excel workbook to change these number formats.');
 assertNumberPatch(patch);
 return selected(snapshot.range).some(key=>Object.hasOwn(snapshot.number!.formatCodes,key)||(snapshot.formats[key]?.numberFormat??'General')!==patch.numberFormat||patch.numberFormat!=='General'&&effectiveDecimals(snapshot.formats[key]??{})!==patch.decimals);
}
export function sheetNumberPreview(state:SheetNumberState|undefined,draft:SheetSettingsDraft,fallback=''):string{
 const current=state?.preview.value??fallback;if(!state?.eligible||!Object.hasOwn(draft,'numberFormat')||state.preview.resultType!=='number'||state.preview.numericValue===undefined)return current;
 try{const patch=sheetSettingsPatchFromDraft({numberFormat:draft.numberFormat,decimals:draft.decimals});assertNumberPatch(patch);const raw=String(Number(state.preview.numericValue.toPrecision(15)));return formatSheetDisplay(raw,{numberFormat:patch.numberFormat as SheetNumberMode,...(patch.numberFormat!=='General'?{decimals:patch.decimals as number}:{})})}catch{return current}
}
export function captureSheetFormatSettings(binding:SheetFormatSettingsBinding):SheetFormatSettingsSnapshot{
 const context=binding.capture();if(!context||context.identity===undefined||context.identity===null)throw Error('Select editable worksheet cells first.');
 const formats=normalizeSheetFormats(context.formats),effective=context.effectiveFormats?normalizeSheetFormats(context.effectiveFormats):formats,range={...context.range},keys=selected(range),values={} as SheetSettingsValues;
 for(const field of sheetSettingsFields){const entries=keys.map(key=>(field==='align'?formats:effective)[key]?.[field]);(values as Record<string,unknown>)[field]=entries.every(value=>value===entries[0])?entries[0]:null;}
 const borders=keys.map(key=>formats[key]?.borderSides);values.borderSides=borders.every(value=>value===borders[0])?borders[0]:null;
 const number=numberContext(context.number);return {identity:context.identity,range,formats,signature:JSON.stringify(formats),values,number,numberSignature:JSON.stringify(number)??'',numberState:numberState(number,formats,range)};
}
export function assertSheetFormatSettings(snapshot:SheetFormatSettingsSnapshot,binding:SheetFormatSettingsBinding){
 const current=binding.capture();if(!current||current.identity!==snapshot.identity||current.range.anchor!==snapshot.range.anchor||current.range.focus!==snapshot.range.focus||JSON.stringify(normalizeSheetFormats(current.formats))!==snapshot.signature||(JSON.stringify(numberContext(current.number))??'')!==snapshot.numberSignature)throw Error('The worksheet or selection changed. Reopen Format Cells.');
}
/** Validate the complete patch before computing a replacement; no silent unsupported fields. */
export function effectiveSheetSettingsPatch(snapshot:SheetFormatSettingsSnapshot,patch:SheetSettingsPatch):SheetSettingsPatch{
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||![Object.prototype,null].includes(Object.getPrototypeOf(patch)))throw Error('Invalid cell settings.');
 if(Object.getOwnPropertySymbols(patch).length)throw Error('Unsupported cell setting.');
 const descriptors=Object.getOwnPropertyDescriptors(patch);for(const [key,descriptor] of Object.entries(descriptors)){if(!sheetSettingsFields.includes(key as SheetSettingsField)||!descriptor.enumerable||!Object.hasOwn(descriptor,'value'))throw Error('Unsupported cell setting.');if(key==='align'&&!['left','center','right'].includes(descriptor.value))throw Error('Choose Left, Center or Right horizontal alignment.');}
 const changedNumber=numericIntent(snapshot,patch),next=patchSheetFormats(snapshot.formats,snapshot.range,patch),keys=selected(snapshot.range),effective:SheetSettingsPatch={};
 if(changedNumber){effective.numberFormat=patch.numberFormat;effective.decimals=patch.decimals;}
 for(const field of Object.keys(patch) as SheetSettingsField[]){if(field==='numberFormat'||field==='decimals')continue;if(keys.some(key=>next[key]?.[field]!==snapshot.formats[key]?.[field]))(effective as Record<string,unknown>)[field]=patch[field];}
 return effective;
}
export function applySheetFormatSettings(snapshot:SheetFormatSettingsSnapshot,binding:SheetFormatSettingsBinding,patch:SheetSettingsPatch){
 assertSheetFormatSettings(snapshot,binding);const effective=effectiveSheetSettingsPatch(snapshot,patch);if(!Object.keys(effective).length)return false;
 // Recheck immediately before the parent's real guarded history transaction.
 assertSheetFormatSettings(snapshot,binding);return binding.apply(snapshot.identity,effective);
}
export type SheetSettingsDraft=Partial<Record<SheetSettingsField,string|boolean|null>>;
export function sheetSettingsPatchFromDraft(draft:SheetSettingsDraft):SheetSettingsPatch{
 if(!draft||typeof draft!=='object'||Array.isArray(draft)||![Object.prototype,null].includes(Object.getPrototypeOf(draft))||Object.getOwnPropertySymbols(draft).length)throw Error('Invalid cell settings.');
 for(const descriptor of Object.values(Object.getOwnPropertyDescriptors(draft)))if(!descriptor.enumerable||!Object.hasOwn(descriptor,'value'))throw Error('Invalid cell settings.');
 const patch:SheetSettingsPatch={};
 for(const [field,value] of Object.entries(draft)){
  if(!sheetSettingsFields.includes(field as SheetSettingsField))throw Error('Unsupported cell setting.');
  if(field==='align'){
   if(typeof value!=='string'||!['left','center','right'].includes(value))throw Error('Choose Left, Center or Right horizontal alignment.');
   patch.align=value as 'left'|'center'|'right';
  }else if(field==='numberFormat'){
   if(typeof value!=='string'||!['General','Number','Percentage'].includes(value))throw Error('Choose General, Number or Percentage.');patch.numberFormat=value as SheetNumberMode;
  }else if(field==='decimals'){
   if(value===null)patch.decimals=null;else if(typeof value==='string'&&/^\d{1,2}$/.test(value)&&Number(value)<=10)patch.decimals=Number(value);else throw Error('Enter decimal places from 0 to 10.');
  }else if(field==='fontSize'){
   if(value==='')patch.fontSize=null;
   else if(typeof value==='string'&&/^\d+(?:\.\d+)?$/.test(value))patch.fontSize=Number(value);
   else throw Error('Enter a font size from 1 to 200 in half-point steps.');
  }else (patch as Record<string,unknown>)[field]=value===''?null:value;
 }
 // Validate even when no cell originally has this property.
 patchSheetFormats({}, {anchor:'A1',focus:'A1'},patch);return patch;
}
