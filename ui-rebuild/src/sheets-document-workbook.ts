import {normalizeSheetWorkbook,inferSheetCellType,type SheetWorkbook} from './sheets-workbook.ts';
import {displayWorkbookCell} from './sheets-workbook-display.ts';
import {calculate,type FileDoc} from './model.ts';
/** Old projects have no explicit literal types. Preserve spelling and refuse a conversion if typed calculation would change a result. */
export function workbookForDocument(file:FileDoc):SheetWorkbook{
 if(file.workbook)return normalizeSheetWorkbook(file.workbook);
 const workbook=normalizeSheetWorkbook({profile:'xlsx-bounded-v1',activeSheet:0,warnings:[],worksheets:[{id:'sheet1',name:'Sheet1',state:'visible',cells:file.cells,cellTypes:Object.fromEntries(Object.entries(file.cells).map(([key,value])=>[key,inferSheetCellType(value)==='boolean'?'string':inferSheetCellType(value)])),cellFormats:file.cellFormats??{},formulaCaches:{}}]});
 const ambiguous=Object.values(file.cells).some(value=>value.trim()!==''&&Number.isFinite(Number(value))&&inferSheetCellType(value)==='string');
 if(ambiguous)for(const [key,raw]of Object.entries(file.cells)){if(!raw.startsWith('='))continue;const previous=calculate(raw,file.cells,new Set([key])),next=displayWorkbookCell(workbook,0,key);const same=next.numericValue!==undefined&&previous.trim()!==''&&Number.isFinite(Number(previous))?Number(next.numericValue.toPrecision(15))===Number(previous):next.value===previous;if(next.source==='unavailable'||!same)throw Error('This older project has numeric-looking text with ambiguous formula types. Keep a native copy or CSV; resolve those cell types before Excel export.');}
 return workbook;
}
