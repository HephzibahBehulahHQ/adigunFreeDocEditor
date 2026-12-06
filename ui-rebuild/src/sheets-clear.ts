import {sheetBounds,type SheetRange} from './sheets-selection.ts';
import {normalizeSheetFormats,type SheetFormats} from './sheets-format.ts';
import {clearedSheetRange} from './sheets-clipboard.ts';
/** Clears direct overrides, allowing inherited worksheet/table styling to show through. */
export function planSheetClear(cells:Record<string,string>,formats:SheetFormats,range:SheetRange,mode:'formats'|'all'){
 if(mode!=='formats'&&mode!=='all')throw Error('Unsupported worksheet clear operation.');
 const bounds=sheetBounds(range),next=normalizeSheetFormats(formats);
 for(let row=bounds.top;row<=bounds.bottom;row++)for(let column=bounds.left;column<=bounds.right;column++)delete next[String.fromCharCode(65+column)+row];
 return {cells:mode==='all'?clearedSheetRange({cells,range}):cells,formats:next,range:{...range}};
}
