import {renderSheetsGalleryItem} from './SheetsGalleryItem';
import type {ReactNode} from 'react';
import './sheets-ribbon.css';
import {OfficeRibbon} from './OfficeRibbon';
import type {OfficeRibbonItem} from './OfficeRibbon';
import type {SheetViewState} from './SheetViewControls';
import {sheetsRibbonCatalog,type SheetsRibbonTab} from './sheets-ribbon-catalog';
export function SheetsRibbon({tab,onCommand,view,filterActive=false,blocked=false,renderControl,isChecked}:{tab:SheetsRibbonTab;onCommand:(id:string)=>void;view:SheetViewState;filterActive?:boolean;blocked?:boolean;isChecked?:(id:string)=>boolean|undefined;renderControl?:(item:OfficeRibbonItem)=>ReactNode|undefined}){
 function decorate(entry:OfficeRibbonItem,groupId?:string):OfficeRibbonItem{
  const key=entry.id.replace('sheets.view.','') as keyof SheetViewState;
  const check=entry.id.startsWith('sheets.view.')&&['gridlines','formulaBar','headings','freezeTopRow'].includes(key);
  const compact=!!groupId&&['sheets.font','sheets.alignment','sheets.number','sheets.cells','sheets.editing'].includes(groupId)||['sheets.clipboard.cut','sheets.clipboard.copy'].includes(entry.id);
  const alignmentIcons:Record<string,string>={'sheets.align.left-align':'AlignLeft','sheets.align.center-align':'AlignCenter','sheets.align.right-align':'AlignRight','sheets.vertical.top-align':'AlignVerticalJustifyStart','sheets.vertical.middle-align':'AlignVerticalJustifyCenter','sheets.vertical.bottom-align':'AlignVerticalJustifyEnd'};
  return {...entry,icon:alignmentIcons[entry.id]??entry.icon,size:compact?'small':entry.size,kind:check?'check':entry.kind,checked:check?Boolean(view[key]):entry.id==='sheets.filter'?filterActive:isChecked?.(entry.id),disabled:blocked,disabledReason:blocked?'Finish the current operation before using worksheet commands.':undefined,children:entry.children?.map(child=>decorate(child))};
 }
 return <div data-sheets-ribbon="complete-source-catalog" data-sheets-ribbon-tab={tab} data-sheet-autosum={tab==='Home'||tab==='Formulas'?'sheets-autosum':undefined} data-sheet-fill={tab==='Home'?'sheets-fill':undefined} data-sheet-view={tab==='View'?'sheets-view':undefined}><OfficeRibbon inspectUnavailable={!blocked} renderMenuItem={renderSheetsGalleryItem} groups={sheetsRibbonCatalog[tab].map(group=>({...group,launcher:group.launcher?decorate(group.launcher):undefined,items:group.items.map(entry=>decorate(entry,group.id))}))} onCommand={onCommand} renderControl={renderControl} ariaLabel={'Sheets '+tab+' ribbon'}/></div>;
}
