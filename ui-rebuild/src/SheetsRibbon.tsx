import type {ReactNode} from 'react';
import './sheets-ribbon.css';
import {OfficeRibbon} from './OfficeRibbon';
import type {OfficeRibbonItem} from './OfficeRibbon';
import type {SheetViewState} from './SheetViewControls';
import {sheetsRibbonCatalog,sheetsRibbonReferenceGaps,type SheetsRibbonItem,type SheetsRibbonTab} from './sheets-ribbon-catalog';
export function SheetsRibbon({tab,onCommand,view,filterActive=false,blocked=false,renderControl}:{tab:SheetsRibbonTab;onCommand:(id:string)=>void;view:SheetViewState;filterActive?:boolean;blocked?:boolean;renderControl?:(item:OfficeRibbonItem)=>ReactNode|undefined}){
 function decorate(entry:SheetsRibbonItem):OfficeRibbonItem{
  const key=entry.id.replace('sheets.view.','') as keyof SheetViewState;
  const check=entry.id.startsWith('sheets.view.')&&['gridlines','formulaBar','headings','freezeTopRow'].includes(key);
  return {...entry,kind:check?'check':entry.kind,checked:check?Boolean(view[key]):entry.id==='sheets.filter'?filterActive:undefined,disabled:blocked,disabledReason:blocked?'Finish the current operation before using worksheet commands.':undefined,children:entry.children?.map(decorate)};
 }
 return <div data-sheets-ribbon="complete-source-catalog"><OfficeRibbon groups={sheetsRibbonCatalog[tab].map(group=>({...group,items:group.items.map(decorate)}))} onCommand={onCommand} renderControl={renderControl} ariaLabel={'Sheets '+tab+' ribbon'}/>{sheetsRibbonReferenceGaps[tab]&&<p className="sheets-ribbon-reference-note" role="note">{sheetsRibbonReferenceGaps[tab]}</p>}</div>;
}
