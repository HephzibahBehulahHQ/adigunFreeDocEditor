import {sheetClipboardText,planSheetPaste,clearedSheetRange,type SheetClipboardSnapshot} from './sheets-clipboard.ts';
import {sheetBounds,type SheetRange} from './sheets-selection.ts';
import {normalizeSheetFormats,type SheetFormats} from './sheets-format.ts';
import {serializeTsv,csvLimits} from './sheets-csv.ts';
export const sheetNativeClipboardMime='web application/x-adigun-sheet+json';
export const sheetNativeClipboardLimits={bytes:8*1024*1024,units:csvLimits.bytes,companionBytes:csvLimits.bytes,cells:2600} as const;
export type FormattedSheetSnapshot=SheetClipboardSnapshot&{formats:SheetFormats};
type NativePayload={format:'adigun-sheet-clipboard';version:1;width:number;height:number;cells:Record<string,string>;formats:SheetFormats};
type ClipboardPort={writeText?:(text:string)=>Promise<void>;write?:(items:ClipboardItem[])=>Promise<void>;readText?:()=>Promise<string>;read?:()=>Promise<ClipboardItem[]>};
const key=(column:number,row:number)=>String.fromCharCode(65+column)+row;
function nativeCompanion(cells:Record<string,string>,width:number,height:number){try{return serializeTsv(Array.from({length:height},(_,row)=>Array.from({length:width},(_,column)=>cells[key(column,row+1)])))}catch(error){if(error instanceof Error&&/2 MiB/.test(error.message))throw Error('Native clipboard requires a plain TSV companion within 2 MiB after UTF-8 encoding, escaping and line endings. Use native Save As for larger ranges.');throw error;}}
function ownRecord(value:unknown,label:string):Record<string,unknown>{if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error('Invalid native clipboard '+label+'.');const descriptors=Object.getOwnPropertyDescriptors(value);if(Object.getOwnPropertySymbols(value).length||Object.values(descriptors).some(item=>!Object.hasOwn(item,'value')||!item.enumerable))throw Error('Invalid native clipboard '+label+'.');return Object.fromEntries(Object.entries(descriptors).map(([name,item])=>[name,item.value]));}
export function encodeNativeSheetClipboard(snapshot:FormattedSheetSnapshot){
 const b=sheetBounds(snapshot.range),width=b.right-b.left+1,height=b.bottom-b.top+1,source=normalizeSheetFormats(snapshot.formats),cells:Record<string,string>=Object.create(null),formats:SheetFormats=Object.create(null);let units=0;
 for(let row=0;row<height;row++)for(let column=0;column<width;column++){const origin=key(b.left+column,b.top+row),target=key(column,row+1),value=snapshot.cells[origin]??'';if(typeof value!=='string')throw Error('Clipboard requires text cell values.');units+=value.length;if(units>sheetNativeClipboardLimits.units)throw Error('Clipboard cell text exceeds the native payload limit.');cells[target]=value;if(source[origin])formats[target]={...source[origin]};}
 const text=nativeCompanion(cells,width,height),native=JSON.stringify({format:'adigun-sheet-clipboard',version:1,width,height,cells,formats} satisfies NativePayload);if(new TextEncoder().encode(native).length>sheetNativeClipboardLimits.bytes)throw Error('Native clipboard payload is too large.');return {native,text};
}
export function parseNativeSheetClipboard(text:string):NativePayload{
 if(typeof text!=='string'||text.length>sheetNativeClipboardLimits.bytes||new TextEncoder().encode(text).length>sheetNativeClipboardLimits.bytes)throw Error('Native clipboard payload is too large.');let parsed:unknown;try{parsed=JSON.parse(text)}catch{throw Error('Native clipboard data is not valid JSON.')}
 const v=ownRecord(parsed,'payload');if(Object.keys(v).sort().join(',')!=='cells,format,formats,height,version,width'||v.format!=='adigun-sheet-clipboard'||v.version!==1||!Number.isInteger(v.width)||!Number.isInteger(v.height)||Number(v.width)<1||Number(v.width)>26||Number(v.height)<1||Number(v.height)>100)throw Error('Unsupported native clipboard profile or dimensions.');
 const cells=ownRecord(v.cells,'cells'),width=Number(v.width),height=Number(v.height);if(Object.keys(cells).length!==width*height)throw Error('Native clipboard cell dimensions are inconsistent.');let units=0;
 for(let row=1;row<=height;row++)for(let column=0;column<width;column++){const value=cells[key(column,row)];if(typeof value!=='string')throw Error('Native clipboard cells must contain text.');units+=value.length;if(units>sheetNativeClipboardLimits.units)throw Error('Native clipboard text budget exceeded.');}
 nativeCompanion(cells as Record<string,string>,width,height);
 const rawFormats=ownRecord(v.formats,'formats'),formats=normalizeSheetFormats(rawFormats);for(const address of Object.keys(rawFormats))if(address.charCodeAt(0)-65>=width||Number(address.slice(1))>height)throw Error('Native clipboard styles exceed their cell rectangle.');
 return {format:'adigun-sheet-clipboard',version:1,width,height,cells:cells as Record<string,string>,formats};
}
export function planNativeSheetPaste(snapshot:FormattedSheetSnapshot,payloadText:string){
 const payload=parseNativeSheetClipboard(payloadText),rows=Array.from({length:payload.height},(_,row)=>Array.from({length:payload.width},(_,column)=>payload.cells[key(column,row+1)])),plan=planSheetPaste(snapshot,serializeTsv(rows)),b=sheetBounds(plan.range),formats=normalizeSheetFormats(snapshot.formats);
 for(let row=0;row<payload.height;row++)for(let column=0;column<payload.width;column++){const target=key(b.left+column,b.top+row),style=payload.formats[key(column,row+1)];if(style)formats[target]={...style};else delete formats[target];}
 return {...plan,formats:normalizeSheetFormats(formats)};
}
function richSupported(){return typeof ClipboardItem!=='undefined'&&typeof ClipboardItem.supports==='function'&&ClipboardItem.supports(sheetNativeClipboardMime)}
export async function writeFormattedSheetClipboard(snapshot:FormattedSheetSnapshot,clipboard:ClipboardPort,current:()=>boolean,cut?:(cells:Record<string,string>,formats?:SheetFormats)=>void){
 const native=typeof clipboard.write==='function'&&richSupported(),payload=native?encodeNativeSheetClipboard(snapshot):{text:sheetClipboardText(snapshot),native:''};
 try{if(native)await clipboard.write!([new ClipboardItem({'text/plain':new Blob([payload.text],{type:'text/plain'}),[sheetNativeClipboardMime]:new Blob([payload.native],{type:sheetNativeClipboardMime.slice(4)})})]);else{if(!clipboard.writeText)throw Error();await clipboard.writeText(payload.text)}}catch{throw Error('Clipboard writing was blocked. The source was not cleared. Use keyboard Copy for plain contents if needed.')}
 if(cut){if(!current())throw Error('Original range copied; Cut cancelled because the sheet or selection changed.');let formats:SheetFormats|undefined;if(native){formats=normalizeSheetFormats(snapshot.formats);const b=sheetBounds(snapshot.range);for(let row=b.top;row<=b.bottom;row++)for(let column=b.left;column<=b.right;column++)delete formats[key(column,row)];}cut(clearedSheetRange(snapshot),formats);}
 return native?'native':'text';
}
export async function readFormattedSheetClipboard(snapshot:FormattedSheetSnapshot,clipboard:ClipboardPort,current:()=>boolean,apply:(plan:{cells:Record<string,string>;range:SheetRange;formats?:SheetFormats})=>void){
 let native:string|undefined,text:string|undefined;
 try{if(clipboard.read&&richSupported()){const items=await clipboard.read();const item=items.find(item=>item.types.includes(sheetNativeClipboardMime));if(item){const blob=await item.getType(sheetNativeClipboardMime);if(blob.size>sheetNativeClipboardLimits.bytes)throw Error('Native clipboard payload is too large.');native=await blob.text()}else{const plain=items.find(item=>item.types.includes('text/plain'));if(plain)text=await(await plain.getType('text/plain')).text();else throw Error('Clipboard contains no text cells.')}}else{if(!clipboard.readText)throw Error('Clipboard reading is unavailable.');text=await clipboard.readText()}}catch(error){throw Error(error instanceof Error&&/too large|no text cells/.test(error.message)?error.message:'Clipboard reading was blocked. Use Ctrl/Cmd+V on the grid for plain contents.')}
 if(!current())throw Error('Paste cancelled because the sheet or selection changed.');if(native!==undefined){apply(planNativeSheetPaste(snapshot,native));return 'native' as const;}apply(planSheetPaste(snapshot,text??''));return 'text' as const;
}
