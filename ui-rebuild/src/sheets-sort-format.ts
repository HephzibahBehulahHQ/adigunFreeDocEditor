import {planSheetSort,type SheetSortOptions} from './sheets-sort.ts';
import {sheetBounds,type SheetRange} from './sheets-selection.ts';
import {normalizeSheetFormats,type SheetFormats} from './sheets-format.ts';
/** Sort direct styles with their original records, retaining header and all outside addresses. */
export function planFormattedSheetSort(cells:Record<string,string>,formats:SheetFormats,range:SheetRange,options:SheetSortOptions){
 const original=normalizeSheetFormats(formats),plan=planSheetSort(cells,range,options),next=normalizeSheetFormats(original),b=sheetBounds(range),changed=new Set(plan.changed);
 for(const row of plan.rows)for(let column=b.left;column<=b.right;column++){
  const target=String.fromCharCode(65+column)+row.target,source=String.fromCharCode(65+column)+row.source,style=original[source];
  if(JSON.stringify(style)!==JSON.stringify(next[target]))changed.add(target);
  if(style)next[target]={...style};else delete next[target];
 }
 return {...plan,formats:normalizeSheetFormats(next),changed:[...changed]};
}
