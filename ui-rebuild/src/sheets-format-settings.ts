import {normalizeSheetFormats,patchSheetFormats,type SheetFormats,type SheetFormatPatch,type SheetCellFormat} from './sheets-format.ts';
import {sheetBounds,type SheetRange} from './sheets-selection.ts';
export const sheetSettingsFields=['fontFamily','fontSize','bold','italic','underline','color','fill','align'] as const;
export type SheetSettingsField=typeof sheetSettingsFields[number];
export type SheetSettingsPatch=Pick<SheetFormatPatch,SheetSettingsField>;
export type SheetFormatSettingsContext={identity:unknown;range:SheetRange;formats:SheetFormats;effectiveFormats?:SheetFormats};
export type SheetFormatSettingsBinding={capture:()=>SheetFormatSettingsContext|undefined;apply:(identity:unknown,patch:SheetSettingsPatch)=>boolean};
export type SheetSettingsValues={[K in SheetSettingsField]:SheetCellFormat[K]|null|undefined};
export type SheetFormatSettingsSnapshot={identity:unknown;range:SheetRange;formats:SheetFormats;signature:string;values:SheetSettingsValues};
function selected(range:SheetRange){const bounds=sheetBounds(range),keys:string[]=[];for(let row=bounds.top;row<=bounds.bottom;row++)for(let col=bounds.left;col<=bounds.right;col++)keys.push(String.fromCharCode(65+col)+row);return keys;}
export function captureSheetFormatSettings(binding:SheetFormatSettingsBinding):SheetFormatSettingsSnapshot{
 const context=binding.capture();if(!context||context.identity===undefined||context.identity===null)throw Error('Select editable worksheet cells first.');
 const formats=normalizeSheetFormats(context.formats),effective=context.effectiveFormats?normalizeSheetFormats(context.effectiveFormats):formats,range={...context.range},keys=selected(range),values={} as SheetSettingsValues;
 for(const field of sheetSettingsFields){const entries=keys.map(key=>(field==='align'?formats:effective)[key]?.[field]);(values as Record<string,unknown>)[field]=entries.every(value=>value===entries[0])?entries[0]:null;}
 return {identity:context.identity,range,formats,signature:JSON.stringify(formats),values};
}
export function assertSheetFormatSettings(snapshot:SheetFormatSettingsSnapshot,binding:SheetFormatSettingsBinding){
 const current=binding.capture();if(!current||current.identity!==snapshot.identity||current.range.anchor!==snapshot.range.anchor||current.range.focus!==snapshot.range.focus||JSON.stringify(normalizeSheetFormats(current.formats))!==snapshot.signature)throw Error('The worksheet or selection changed. Reopen Format Cells.');
}
/** Validate the complete patch before computing a replacement; no silent unsupported fields. */
export function effectiveSheetSettingsPatch(snapshot:SheetFormatSettingsSnapshot,patch:SheetSettingsPatch):SheetSettingsPatch{
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||![Object.prototype,null].includes(Object.getPrototypeOf(patch)))throw Error('Invalid cell settings.');
 if(Object.getOwnPropertySymbols(patch).length)throw Error('Unsupported cell setting.');
 const descriptors=Object.getOwnPropertyDescriptors(patch);for(const [key,descriptor] of Object.entries(descriptors)){if(!sheetSettingsFields.includes(key as SheetSettingsField)||!descriptor.enumerable||!Object.hasOwn(descriptor,'value'))throw Error('Unsupported cell setting.');if(key==='align'&&!['left','center','right'].includes(descriptor.value))throw Error('Choose Left, Center or Right horizontal alignment.');}
 const next=patchSheetFormats(snapshot.formats,snapshot.range,patch),keys=selected(snapshot.range),effective:SheetSettingsPatch={};
 for(const field of Object.keys(patch) as SheetSettingsField[]){if(keys.some(key=>next[key]?.[field]!==snapshot.formats[key]?.[field]))(effective as Record<string,unknown>)[field]=patch[field];}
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
  }else if(field==='fontSize'){
   if(value==='')patch.fontSize=null;
   else if(typeof value==='string'&&/^\d+(?:\.\d+)?$/.test(value))patch.fontSize=Number(value);
   else throw Error('Enter a font size from 1 to 200 in half-point steps.');
  }else (patch as Record<string,unknown>)[field]=value===''?null:value;
 }
 // Validate even when no cell originally has this property.
 patchSheetFormats({}, {anchor:'A1',focus:'A1'},patch);return patch;
}
