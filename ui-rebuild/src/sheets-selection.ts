import {sheetCellPattern,sheetGridLimits,sheetBoundsLabel} from './sheets-limits.ts';
import {calculate} from './model.ts';
export type SheetRange={anchor:string;focus:string};
export function sheetCell(key:string){const match=sheetCellPattern.exec(key);return match?{column:match[1].charCodeAt(0)-65,row:Number(match[2])}:undefined}
const address=(column:number,row:number)=>String.fromCharCode(65+column)+row;
export function parseSheetRange(value:string):SheetRange|undefined{const parts=value.trim().toUpperCase().split(':');if(parts.length<1||parts.length>2||parts.some(part=>!sheetCell(part)))return;return {anchor:parts[0],focus:parts[1]??parts[0]}}
export function sheetBounds(range:SheetRange){const a=sheetCell(range.anchor),b=sheetCell(range.focus);if(!a||!b)throw Error('Sheet selection must remain within '+sheetBoundsLabel+'.');return {left:Math.min(a.column,b.column),right:Math.max(a.column,b.column),top:Math.min(a.row,b.row),bottom:Math.max(a.row,b.row)}}
export function formatSheetRange(range:SheetRange){const b=sheetBounds(range),first=address(b.left,b.top),last=address(b.right,b.bottom);return first===last?first:first+':'+last}
export function moveSheetRange(range:SheetRange,columnDelta:number,rowDelta:number,extend=false):SheetRange{const focus=sheetCell(range.focus)!;sheetBounds(range);const key=address(Math.max(0,Math.min(sheetGridLimits.columns-1,focus.column+columnDelta)),Math.max(1,Math.min(sheetGridLimits.rows,focus.row+rowDelta)));return {anchor:extend?range.anchor:key,focus:key}}
export function sheetSelectionSummary(range:SheetRange,cells:Record<string,string>){
 const b=sheetBounds(range);let count=0,total=0,errors=0,activeValue='';
 for(let row=b.top;row<=b.bottom;row++)for(let column=b.left;column<=b.right;column++){const key=address(column,row),value=calculate(cells[key]??'',cells,new Set([key]));if(key===range.anchor)activeValue=value;if(/^#(?:REF!|CYCLE!|LIMIT!|FORMULA\?)$/.test(value)){errors++;continue}if(!value.trim())continue;const number=Number(value);if(!Number.isFinite(number))continue;count++;total+=number}
 return {cells:(b.right-b.left+1)*(b.bottom-b.top+1),count,total,average:count?total/count:0,errors,activeValue};
}
export function displaySheetNumber(value:number){return Number.isFinite(value)?String(Number(value.toPrecision(12))):'Overflow'}
