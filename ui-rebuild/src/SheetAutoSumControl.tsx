import {sheetAggregateFunctions,type SheetAggregateFunction} from './sheets-autosum';
export function SheetAutoSumControl({onApply,disabled=false}:{onApply:(operation:SheetAggregateFunction)=>void;disabled?:boolean}){
 return <div className="sheet-autosum" data-sheet-autosum="sheets-autosum"><button className="tool-btn" aria-label="Σ AutoSum" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>onApply('SUM')}>Σ AutoSum</button><select aria-label="AutoSum function" title="AutoSum function" value="" disabled={disabled} onChange={event=>onApply(event.target.value as SheetAggregateFunction)}><option value="" disabled>▾</option>{sheetAggregateFunctions.map(([name,label])=><option key={name} value={name}>{label}</option>)}</select></div>;
}
