import {sheetGridLimits} from './sheets-limits.ts';
import {sheetBounds,sheetCell,type SheetRange} from './sheets-selection.ts';
export type SheetDuplicateOptions={columns:string[];header:boolean;matchCase:boolean};
export const sheetDuplicateLimits={units:4*1024*1024} as const;
const key=(column:number,row:number)=>String.fromCharCode(65+column)+row;
export function planSheetDuplicates(cells:Record<string,string>,range:SheetRange,options:SheetDuplicateOptions){
 const b=sheetBounds(range);if(!Array.isArray(options.columns)||!options.columns.length||options.columns.length>sheetGridLimits.columns||options.columns.some(column=>typeof column!=='string')||typeof options.header!=='boolean'||typeof options.matchCase!=='boolean')throw Error('Choose comparison columns and valid duplicate options.');
 const columns=[...new Set(options.columns.map(column=>column.toUpperCase()))].sort();if(columns.some(column=>{const cell=sheetCell(column+'1');return !cell||cell.column<b.left||cell.column>b.right}))throw Error('Comparison columns must belong to the selected range.');
 let units=0;for(let row=1;row<=sheetGridLimits.rows;row++)for(let column=0;column<sheetGridLimits.columns;column++){const value=cells[key(column,row)]??'';if(typeof value!=='string')throw Error('Duplicate removal requires text cell values.');units+=value.length;if(units>sheetDuplicateLimits.units)throw Error('Duplicate removal exceeds the current worksheet text limit.');if(row>=b.top&&row<=b.bottom&&column>=b.left&&column<=b.right&&value.startsWith('='))throw Error('Selected range contains formulas. Choose a value/text record range.')}
 const start=b.top+(options.header?1:0),kept:number[]=[],seen=new Set<string>();let removed=0;
 for(let row=start;row<=b.bottom;row++){const empty=Array.from({length:b.right-b.left+1},(_,column)=>cells[key(b.left+column,row)]??'').every(value=>value==='');if(empty){kept.push(row);continue}const identity=JSON.stringify(columns.map(column=>{const value=cells[column+row]??'';return options.matchCase?value:value.toLowerCase()}));if(seen.has(identity)){removed++;continue}seen.add(identity);kept.push(row)}
 const next:Record<string,string>=Object.assign(Object.create(null),cells),changed:string[]=[];
 for(let row=start;row<=b.bottom;row++)for(let column=b.left;column<=b.right;column++){const address=key(column,row),originRow=kept[row-start];if(originRow===row)continue;if(originRow!==undefined){const origin=key(column,originRow);if(Object.hasOwn(cells,origin))next[address]=cells[origin];else delete next[address]}else if(Object.hasOwn(cells,address)&&cells[address]!=='')next[address]='';const before=Object.hasOwn(cells,address)?cells[address]:undefined,after=Object.hasOwn(next,address)?next[address]:undefined;if(before!==after)changed.push(address)}
 return {cells:next,removed,retained:kept.length,rows:kept.map((source,index)=>({source,target:start+index})),changed,range:{anchor:key(b.left,b.top),focus:key(b.right,Math.max(b.top,start+kept.length-1))},columns};
}
