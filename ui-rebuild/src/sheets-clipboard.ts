import {sheetGridLimits,sheetBoundsLabel} from './sheets-limits.ts';
import {parseTsv,serializeTsv} from './sheets-csv.ts';
import {sheetBounds,type SheetRange} from './sheets-selection.ts';
export type SheetClipboardSnapshot={cells:Record<string,string>;range:SheetRange};
const key=(column:number,row:number)=>String.fromCharCode(65+column)+row;
export function sheetClipboardText(snapshot:SheetClipboardSnapshot){const b=sheetBounds(snapshot.range);return serializeTsv(Array.from({length:b.bottom-b.top+1},(_,r)=>Array.from({length:b.right-b.left+1},(_,c)=>snapshot.cells[key(b.left+c,b.top+r)]??'')))}
export function clearedSheetRange(snapshot:SheetClipboardSnapshot){const cells:Record<string,string>=Object.assign(Object.create(null),snapshot.cells),b=sheetBounds(snapshot.range);for(let r=b.top;r<=b.bottom;r++)for(let c=b.left;c<=b.right;c++){const address=key(c,r);if(Object.hasOwn(cells,address)&&cells[address]!=='')cells[address]=''}return cells}
export function planSheetPaste(snapshot:SheetClipboardSnapshot,text:string){
 if(text==='')throw Error('Clipboard has no text cell data.');const rows=parseTsv(text),height=rows.length,width=Math.max(...rows.map(row=>row.length)),b=sheetBounds(snapshot.range),single=b.left===b.right&&b.top===b.bottom;
 if(!single&&(b.right-b.left+1!==width||b.bottom-b.top+1!==height))throw Error('Select one destination cell or a range matching the clipboard dimensions.');
 if(b.left+width>sheetGridLimits.columns||b.top+height-1>sheetGridLimits.rows)throw Error('Paste would exceed the current '+sheetBoundsLabel+' worksheet.');
 const cells:Record<string,string>=Object.assign(Object.create(null),snapshot.cells);rows.forEach((row,r)=>{for(let c=0;c<width;c++)cells[key(b.left+c,b.top+r)]=row[c]??''});return {cells,range:{anchor:key(b.left,b.top),focus:key(b.left+width-1,b.top+height-1)}};
}
export async function writeSheetClipboard(snapshot:SheetClipboardSnapshot,write:(text:string)=>Promise<void>,current:()=>boolean,cut?:(cells:Record<string,string>)=>void){
 const text=sheetClipboardText(snapshot);try{await write(text)}catch{throw Error('Clipboard writing was blocked. Use keyboard Copy on the selected grid; clear the source separately if needed.')}
 if(cut){if(!current())throw Error('Original range copied; Cut cancelled because the sheet or selection changed.');cut(clearedSheetRange(snapshot))}return text;
}
export async function readSheetClipboard(snapshot:SheetClipboardSnapshot,read:()=>Promise<string>,current:()=>boolean,apply:(plan:ReturnType<typeof planSheetPaste>)=>void){
 let text:string;try{text=await read()}catch{throw Error('Clipboard reading was blocked. Use Ctrl/Cmd+V on the selected grid.')}
 if(!current())throw Error('Paste cancelled because the sheet or selection changed.');apply(planSheetPaste(snapshot,text));
}
