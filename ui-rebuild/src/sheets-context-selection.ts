import {sheetBounds,sheetCell,type SheetRange} from './sheets-selection.ts';
export type SheetContextTarget={kind:'cell';key:string}|{kind:'row';row:number}|{kind:'column';column:string}|{kind:'corner'};
/** Right-click inside an existing range retains it; header routes select complete bounded rows/columns. */
export function sheetContextSelection(target:SheetContextTarget,current:SheetRange):SheetRange{
 const bounds=sheetBounds(current);
 if(target.kind==='corner')return {anchor:'A1',focus:'Z100'};
 if(target.kind==='row'){if(!Number.isInteger(target.row)||target.row<1||target.row>100)throw Error('Context row must remain within 1–100.');return {anchor:'A'+target.row,focus:'Z'+target.row}}
 if(target.kind==='column'){if(!/^[A-Z]$/.test(target.column))throw Error('Context column must remain within A–Z.');return {anchor:target.column+'1',focus:target.column+'100'}}
 const cell=sheetCell(target.key);if(!cell)throw Error('Context cell must remain within A1–Z100.');return cell.column>=bounds.left&&cell.column<=bounds.right&&cell.row>=bounds.top&&cell.row<=bounds.bottom?{...current}:{anchor:target.key,focus:target.key};
}
