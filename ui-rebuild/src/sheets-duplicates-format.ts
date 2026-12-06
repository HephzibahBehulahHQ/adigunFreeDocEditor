import {planSheetDuplicates,type SheetDuplicateOptions} from './sheets-duplicates.ts';
import {sheetBounds,type SheetRange} from './sheets-selection.ts';
import {normalizeSheetFormats,type SheetFormats} from './sheets-format.ts';
/** Compact retained original records and their direct formats; clear trailing overrides together. */
export function planFormattedSheetDuplicates(cells:Record<string,string>,formats:SheetFormats,range:SheetRange,options:SheetDuplicateOptions){
 const original=normalizeSheetFormats(formats),plan=planSheetDuplicates(cells,range,options),next=normalizeSheetFormats(original),b=sheetBounds(range),start=b.top+(options.header?1:0),rows=new Map(plan.rows.map(row=>[row.target,row.source])),changed=new Set(plan.changed);
 for(let row=start;row<=b.bottom;row++)for(let column=b.left;column<=b.right;column++){
  const target=String.fromCharCode(65+column)+row,sourceRow=rows.get(row),style=sourceRow===undefined?undefined:original[String.fromCharCode(65+column)+sourceRow];
  if(JSON.stringify(style)!==JSON.stringify(next[target]))changed.add(target);
  if(style)next[target]={...style};else delete next[target];
 }
 return {...plan,formats:normalizeSheetFormats(next),changed:[...changed]};
}
