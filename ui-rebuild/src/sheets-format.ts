/** Bounded native cell presentation metadata. Does not change cell contents or calculation. */
export const sheetFontFamilies=['Calibri','Arial','Times New Roman','Cambria','Courier New','Verdana','Georgia','Tahoma','Trebuchet MS'] as const;
export type SheetFontFamily=typeof sheetFontFamilies[number];
export type SheetNumberFormat='General'|'Number'|'Currency'|'Percentage';
export type SheetCellFormat={bold?:boolean;italic?:boolean;underline?:boolean;fontFamily?:SheetFontFamily;fontSize?:number;color?:string;fill?:string;align?:'left'|'center'|'right';numberFormat?:SheetNumberFormat;decimals?:number};
export type SheetFormats=Record<string,SheetCellFormat>;
export type SheetFormatPatch={[K in keyof SheetCellFormat]?:SheetCellFormat[K]|null};
export const sheetFormatLimits={cells:2600,fontSizeMin:1,fontSizeMax:200,decimalsMax:10,properties:10} as const;
const fields=['bold','italic','underline','fontFamily','fontSize','color','fill','align','numberFormat','decimals'] as const;
const address=/^[A-Z](?:[1-9]\d?|100)$/;
const rgb=/^#[0-9a-f]{6}$/i;
const plainNumber=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function ownData(value:unknown,label:string):Record<string,unknown>{
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error(label+' must be a plain object.');
 if(Object.getOwnPropertySymbols(value).length)throw Error(label+' cannot contain symbol properties.');
 const result:Record<string,unknown>=Object.create(null);
 for(const [key,descriptor] of Object.entries(Object.getOwnPropertyDescriptors(value))){if(!Object.hasOwn(descriptor,'value')||!descriptor.enumerable)throw Error(label+' must contain enumerable data properties only.');result[key]=descriptor.value;}
 return result;
}
function validValue(key:string,value:unknown){
 if(['bold','italic','underline'].includes(key))return typeof value==='boolean';
 if(key==='fontFamily')return typeof value==='string'&&(sheetFontFamilies as readonly string[]).includes(value);
 if(key==='fontSize')return typeof value==='number'&&Number.isFinite(value)&&value>=1&&value<=200&&Number.isInteger(value*2);
 if(key==='color'||key==='fill')return typeof value==='string'&&rgb.test(value);
 if(key==='align')return value==='left'||value==='center'||value==='right';
 if(key==='numberFormat')return typeof value==='string'&&['General','Number','Currency','Percentage'].includes(value);
 if(key==='decimals')return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=10;
 return false;
}
function normalizeCell(value:unknown):SheetCellFormat{
 const raw=ownData(value,'Cell format'),result:Record<string,unknown>={};
 if(Object.keys(raw).length>fields.length)throw Error('Cell format contains too many properties.');
 for(const key of Object.keys(raw))if(!validValue(key,raw[key]))throw Error('Invalid cell format property: '+key+'.');
 for(const key of fields){const value=raw[key];if(value===undefined)continue;
  // Omit stable defaults; fill remains explicit so white can cover inherited row styling.
  if((['bold','italic','underline'].includes(key)&&value===false)||(key==='fontFamily'&&value==='Calibri')||(key==='fontSize'&&value===11)||(key==='color'&&typeof value==='string'&&value.toUpperCase()==='#000000')||(key==='numberFormat'&&value==='General'))continue;
  result[key]=(key==='color'||key==='fill')?String(value).toUpperCase():value;
 }
 return result as SheetCellFormat;
}
function orderedKeys(value:Record<string,unknown>){return Object.keys(value).sort((a,b)=>Number(a.slice(1))-Number(b.slice(1))||a.charCodeAt(0)-b.charCodeAt(0));}
/** Throws on invalid metadata instead of silently importing a partially styled workbook. */
export function normalizeSheetFormats(value:unknown):SheetFormats{
 const raw=ownData(value,'Worksheet formats');if(Object.keys(raw).length>2600)throw Error('Worksheet formats exceed A1–Z100.');
 for(const key of Object.keys(raw))if(!address.test(key))throw Error('Cell format address must remain within A1–Z100.');
 const result:SheetFormats=Object.create(null);for(const key of orderedKeys(raw)){const cell=normalizeCell(raw[key]);if(Object.keys(cell).length)result[key]=cell;}return result;
}
export function isSheetFormats(value:unknown):value is SheetFormats{try{normalizeSheetFormats(value);return true;}catch{return false;}}
/** null resets one property; an empty patch is a no-op in the canonical representation. */
export function patchSheetFormats(formats:SheetFormats,range:{anchor:string;focus:string},patch:SheetFormatPatch):SheetFormats{
 const base=normalizeSheetFormats(formats),raw=ownData(patch,'Format patch');
 for(const key of Object.keys(raw))if(!(fields as readonly string[]).includes(key)||(raw[key]!==null&&!validValue(key,raw[key])))throw Error('Invalid format patch property: '+key+'.');
 const ends=[range?.anchor,range?.focus];if(!ends.every(key=>typeof key==='string'&&address.test(key)))throw Error('Format selection must remain within A1–Z100.');
 const left=Math.min(ends[0].charCodeAt(0),ends[1].charCodeAt(0)),right=Math.max(ends[0].charCodeAt(0),ends[1].charCodeAt(0)),top=Math.min(Number(ends[0].slice(1)),Number(ends[1].slice(1))),bottom=Math.max(Number(ends[0].slice(1)),Number(ends[1].slice(1)));
 for(let row=top;row<=bottom;row++)for(let column=left;column<=right;column++){
  const key=String.fromCharCode(column)+row,next:Record<string,unknown>={...base[key]};for(const property of Object.keys(raw)){if(raw[property]===null)delete next[property];else next[property]=raw[property];}
  const normalized=normalizeCell(next);if(Object.keys(normalized).length)base[key]=normalized;else delete base[key];
 }
 return normalizeSheetFormats(base);
}
/** Input is the calculated display result, never the raw formula. Currency is explicitly USD/en-US. */
export function formatSheetDisplay(calculatedValue:string,format:SheetCellFormat={}):string{
 const normalized=normalizeCell(format),mode=normalized.numberFormat??'General';if(mode==='General')return calculatedValue;
 const source=calculatedValue.trim();if(!source||source.length>1024||!plainNumber.test(source))return calculatedValue;
 const number=Number(source);if(!Number.isFinite(number))return calculatedValue;
 const decimals=normalized.decimals??(mode==='Percentage'?0:2);
 return new Intl.NumberFormat('en-US',{style:mode==='Currency'?'currency':mode==='Percentage'?'percent':'decimal',...(mode==='Currency'?{currency:'USD',currencyDisplay:'symbol'}:{}),useGrouping:mode==='Currency',minimumFractionDigits:decimals,maximumFractionDigits:decimals,notation:'standard'}).format(Object.is(number,-0)?0:number);
}
