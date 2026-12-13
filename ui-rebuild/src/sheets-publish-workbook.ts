import {normalizeSheetWorkbook,type SheetWorkbook} from './sheets-workbook.ts';
import type {SheetFormats} from './sheets-format.ts';
import type {SheetHistoryMetadata} from './sheets-history.ts';

const sameEntries=(a:Record<string,string>,b:Record<string,string>)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(key=>Object.hasOwn(b,key)&&a[key]===b[key]);

/** Preserve current caches for presentation edits; history caches may predate edits on other sheets. */
export function publishSheetWorkbook(currentWorkbook:SheetWorkbook,cells:Record<string,string>,formats:SheetFormats,metadata:SheetHistoryMetadata):SheetWorkbook{
 const current=normalizeSheetWorkbook(currentWorkbook);
 const candidate=normalizeSheetWorkbook({...current,worksheets:current.worksheets.map((sheet,index)=>index===current.activeSheet?{...sheet,cells,cellFormats:formats,cellTypes:metadata.cellTypes,formatCodes:metadata.formatCodes??{},formulaCaches:{}}:sheet)});
 const before=current.worksheets[current.activeSheet],after=candidate.worksheets[candidate.activeSheet];
 const unchanged=sameEntries(before.cells,after.cells)&&sameEntries(before.cellTypes,after.cellTypes);
 for(let index=0;index<candidate.worksheets.length;index++)candidate.worksheets[index].formulaCaches=unchanged?current.worksheets[index].formulaCaches:{};
 return candidate;
}
