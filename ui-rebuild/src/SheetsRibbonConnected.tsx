import {SheetsRibbon} from './SheetsRibbon';
import {sheetsRibbonTabs,type SheetsRibbonTab} from './sheets-ribbon-catalog';
import {runSheetsRibbonCommand,type SheetsRibbonCallbacks} from './sheets-ribbon-commands';
import type {SheetViewState} from './SheetViewControls';
export type SheetsRibbonConnectedProps={tab:string;view:SheetViewState;filterActive:boolean;blocked:boolean;callbacks:SheetsRibbonCallbacks};
/** One source-catalog ribbon; real commands retain their existing editing transaction handlers. */
export function SheetsRibbonConnected({tab,view,filterActive,blocked,callbacks}:SheetsRibbonConnectedProps){
 const activeTab=sheetsRibbonTabs.includes(tab as SheetsRibbonTab)?tab as SheetsRibbonTab:'Home';
 return <SheetsRibbon tab={activeTab} view={view} filterActive={filterActive} blocked={blocked} onCommand={id=>{if(!blocked)runSheetsRibbonCommand(id,callbacks);}}/>;
}
