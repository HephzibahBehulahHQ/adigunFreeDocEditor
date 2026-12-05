import type {ReactNode} from 'react';
import {SheetsRibbon} from './SheetsRibbon';
import {sheetsRibbonTabs,type SheetsRibbonTab} from './sheets-ribbon-catalog';
import {runSheetsRibbonCommand,type SheetsRibbonCallbacks} from './sheets-ribbon-commands';
import {SheetAutoSumControl} from './SheetAutoSumControl';
import {SheetFillControl} from './SheetFillControl';
import {SheetSortControl} from './SheetSortDialog';
import {SheetFindControl} from './SheetsFindReplace';
import {SheetFilterButton} from './SheetFilterDialog';
import {SheetViewControls,type SheetViewState} from './SheetViewControls';
export type SheetsRibbonConnectedProps={tab:string;view:SheetViewState;filterActive:boolean;blocked:boolean;callbacks:SheetsRibbonCallbacks;supplemental?:ReactNode};
/** The native quick-action row preserves established editing controls, outside catalog counts. */
export function SheetsRibbonConnected({tab,view,filterActive,blocked,callbacks,supplemental}:SheetsRibbonConnectedProps){
 const activeTab=sheetsRibbonTabs.includes(tab as SheetsRibbonTab)?tab as SheetsRibbonTab:'Home';
 const run=(id:string)=>{if(!blocked)runSheetsRibbonCommand(id,callbacks);};
 const quick=activeTab==='Home'?<><SheetAutoSumControl onApply={callbacks.aggregate} disabled={blocked}/><SheetFillControl onFill={callbacks.fill} disabled={blocked}/><SheetSortControl onSort={callbacks.sort} onFilter={callbacks.filter}/><SheetFindControl onAction={callbacks.find}/></>:activeTab==='Formulas'?<button className="tool-btn" aria-label="AutoSum" onMouseDown={event=>event.preventDefault()} onClick={()=>callbacks.aggregate('SUM')}>Σ AutoSum</button>:activeTab==='Data'?<><button className="tool-btn" aria-label="Sort A→Z" onMouseDown={event=>event.preventDefault()} onClick={()=>callbacks.sort('asc')}>Sort A→Z</button><button className="tool-btn" aria-label="Sort Z→A" onMouseDown={event=>event.preventDefault()} onClick={()=>callbacks.sort('desc')}>Sort Z→A</button><SheetFilterButton active={filterActive} onToggle={callbacks.filter}/><button className="tool-btn" aria-label="Remove Duplicates" onMouseDown={event=>event.preventDefault()} onClick={callbacks.duplicates}>Remove Duplicates</button></>:activeTab==='View'?<SheetViewControls view={view} onChange={callbacks.changeView} onZoom={callbacks.zoom}/>:null;
 return <div className="sheets-connected-ribbon" style={{display:'flex',flexDirection:'column',minWidth:0}}>
  {/* Earlier DOM placement keeps native checkbox/select semantics for established workflows. Visual order follows the complete ribbon. */}
  {(quick||supplemental)&&<fieldset disabled={blocked} className="sheets-ribbon-quick-actions" aria-label="Worksheet quick actions" style={{order:1,display:'flex',alignItems:'center',gap:8,border:0,borderTop:'1px solid #e8ebee',margin:0,padding:'3px 10px',minWidth:0,overflowX:'auto'}}>{quick}{supplemental}</fieldset>}
  <div style={{order:0,minWidth:0}}><SheetsRibbon tab={activeTab} view={view} filterActive={filterActive} blocked={blocked} onCommand={run}/></div>
 </div>;
}
