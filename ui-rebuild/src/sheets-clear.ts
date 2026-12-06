import {sheetBounds,type SheetRange} from './sheets-selection.ts';
import {normalizeSheetFormats,type SheetFormats} from './sheets-format.ts';
import type {SheetHistoryMetadata} from './sheets-history.ts';
import {clearedSheetRange} from './sheets-clipboard.ts';
/** Clears direct overrides, allowing inherited worksheet/table styling to show through. */
export function planSheetClear(cells:Record<string,string>,formats:SheetFormats,range:SheetRange,mode:'formats'|'all',metadata?:SheetHistoryMetadata){
 if(mode!=='formats'&&mode!=='all')throw Error('Unsupported worksheet clear operation.');
 const bounds=sheetBounds(range),next=normalizeSheetFormats(formats);
 for(let row=bounds.top;row<=bounds.bottom;row++)for(let column=bounds.left;column<=bounds.right;column++)delete next[String.fromCharCode(65+column)+row];
 const nextCells=mode==='all'?clearedSheetRange({cells,range}):cells;
 let nextMetadata=metadata;
 if(metadata){
  const cellTypes={...metadata.cellTypes},formatCodes={...metadata.formatCodes};let changed=false;
  for(let row=bounds.top;row<=bounds.bottom;row++)for(let column=bounds.left;column<=bounds.right;column++){
   const key=String.fromCharCode(65+column)+row;
   if(Object.hasOwn(formatCodes,key)){delete formatCodes[key];changed=true}
   if(mode==='all'&&Object.hasOwn(nextCells,key)&&cellTypes[key]!=='string'){cellTypes[key]='string';changed=true}
   if(cells[key]!==nextCells[key]||Object.hasOwn(formats,key))changed=true;
  }
  // Retain caches on a genuine no-op; changing contents or display metadata invalidates them.
  if(changed)nextMetadata={cellTypes,formulaCaches:{},...(Object.keys(formatCodes).length?{formatCodes}:{})};
 }
 return {cells:nextCells,formats:next,range:{...range},...(nextMetadata?{metadata:nextMetadata}:{})};
}
