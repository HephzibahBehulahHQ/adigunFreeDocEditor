import {planRepeatSheetFill,type SheetFillDirection} from './sheets-fill.ts';
import {sheetBounds,type SheetRange} from './sheets-selection.ts';
import {normalizeSheetFormats,type SheetFormats} from './sheets-format.ts';
const key=(column:number,row:number)=>String.fromCharCode(65+column)+row;
const rectangle=(left:number,top:number,right:number,bottom:number):SheetRange=>({anchor:key(left,top),focus:key(right,bottom)});
/** Copy original source direct styles alongside values/formulas, without cascading through overwritten targets. */
export function planRepeatFormattedSheetFill(cells:Record<string,string>,formats:SheetFormats,source:SheetRange,destination:SheetRange){
 const original=normalizeSheetFormats(formats),plan=planRepeatSheetFill(cells,source,destination),next=normalizeSheetFormats(original),s=sheetBounds(source),d=sheetBounds(destination),width=s.right-s.left+1,height=s.bottom-s.top+1,mod=(value:number,size:number)=>(value%size+size)%size,changed=new Set(plan.changed);
 for(let row=d.top;row<=d.bottom;row++)for(let column=d.left;column<=d.right;column++){
  if(column>=s.left&&column<=s.right&&row>=s.top&&row<=s.bottom)continue;
  const target=key(column,row),origin=key(s.left+mod(column-s.left,width),s.top+mod(row-s.top,height)),style=original[origin];
  if(JSON.stringify(style)!==JSON.stringify(next[target]))changed.add(target);
  if(style)next[target]={...style};else delete next[target];
 }
 return {...plan,formats:normalizeSheetFormats(next),changed:[...changed]};
}
export function planDirectionalFormattedSheetFill(cells:Record<string,string>,formats:SheetFormats,selection:SheetRange,direction:SheetFillDirection){
 const d=sheetBounds(selection);let source:SheetRange;
 if(direction==='down')source=rectangle(d.left,d.top,d.right,d.top);else if(direction==='up')source=rectangle(d.left,d.bottom,d.right,d.bottom);else if(direction==='right')source=rectangle(d.left,d.top,d.left,d.bottom);else if(direction==='left')source=rectangle(d.right,d.top,d.right,d.bottom);else throw Error('Unsupported Fill direction.');
 return planRepeatFormattedSheetFill(cells,formats,source,selection);
}
