import {sheetGridLimits,sheetBoundsLabel} from './sheets-limits.ts';
import {calculate} from './model.ts';
import {sheetBounds,type SheetRange} from './sheets-selection.ts';
export const sheetAggregateFunctions=[['SUM','Sum'],['AVERAGE','Average'],['COUNT','Count Numbers'],['MAX','Max'],['MIN','Min']] as const;
export type SheetAggregateFunction=typeof sheetAggregateFunctions[number][0];
const key=(column:number,row:number)=>String.fromCharCode(65+column)+row;
export function planSheetAutoSum(cells:Record<string,string>,range:SheetRange,operation:SheetAggregateFunction='SUM'){
 if(!sheetAggregateFunctions.some(([name])=>name===operation))throw Error('Unsupported AutoSum function.');
 const b=sheetBounds(range),changes:Record<string,string>=Object.create(null);let output:SheetRange;
 const numeric=(column:number,row:number)=>{const address=key(column,row),value=calculate(cells[address]??'',cells,new Set([address]));return value.trim()!==''&&Number.isFinite(Number(value))};
 function put(column:number,row:number,start:string,end:string){if(column>sheetGridLimits.columns-1||row>sheetGridLimits.rows)throw Error('AutoSum result would exceed '+sheetBoundsLabel+'.');const address=key(column,row);if((cells[address]??'')!=='')throw Error('AutoSum needs empty result cells. Existing contents were preserved.');changes[address]=`=${operation}(${start}:${end})`}
 if(b.left===b.right&&b.top===b.bottom){
  if(b.top>1&&numeric(b.left,b.top-1)){let first=b.top-1;while(first>1&&numeric(b.left,first-1))first--;put(b.left,b.top,key(b.left,first),key(b.left,b.top-1))}
  else if(b.left>0&&numeric(b.left-1,b.top)){let first=b.left-1;while(first>0&&numeric(first-1,b.top))first--;put(b.left,b.top,key(first,b.top),key(b.left-1,b.top))}
  else throw Error('Select source cells or an empty cell directly below or beside numeric data.');
  output={anchor:key(b.left,b.top),focus:key(b.left,b.top)};
 }else if(b.top===b.bottom){put(b.right+1,b.top,key(b.left,b.top),key(b.right,b.top));output={anchor:key(b.right+1,b.top),focus:key(b.right+1,b.top)}}
 else{for(let column=b.left;column<=b.right;column++)put(column,b.bottom+1,key(column,b.top),key(column,b.bottom));output={anchor:key(b.left,b.bottom+1),focus:key(b.right,b.bottom+1)}}
 return {cells:Object.assign(Object.create(null),cells,changes) as Record<string,string>,range:output,changes};
}
