import {sheetGridLimits,sheetBoundsLabel,sheetLastAddress,sheetLastColumn,sheetColumnPattern} from './sheets-limits.ts';
import {sheetBounds,sheetCell,type SheetRange} from './sheets-selection.ts';
export type SheetContextTarget={kind:'cell';key:string}|{kind:'row';row:number}|{kind:'column';column:string}|{kind:'corner'};
/** Right-click inside an existing range retains it; header routes select complete bounded rows/columns. */
export function sheetContextSelection(target:SheetContextTarget,current:SheetRange):SheetRange{
 const bounds=sheetBounds(current);
 if(target.kind==='corner')return {anchor:'A1',focus:sheetLastAddress};
 if(target.kind==='row'){if(!Number.isInteger(target.row)||target.row<1||target.row>sheetGridLimits.rows)throw Error('Context row must remain within 1–'+sheetGridLimits.rows+'.');return {anchor:'A'+target.row,focus:sheetLastColumn+target.row}}
 if(target.kind==='column'){if(!sheetColumnPattern.test(target.column))throw Error('Context column must remain within A–Z.');return {anchor:target.column+'1',focus:target.column+sheetGridLimits.rows}}
 const cell=sheetCell(target.key);if(!cell)throw Error('Context cell must remain within '+sheetBoundsLabel+'.');return cell.column>=bounds.left&&cell.column<=bounds.right&&cell.row>=bounds.top&&cell.row<=bounds.bottom?{...current}:{anchor:target.key,focus:target.key};
}
