import {RibbonIcon} from './OfficeRibbon';
import {SheetsRibbon} from './SheetsRibbon';
import {sheetsRibbonTabs,type SheetsRibbonTab} from './sheets-ribbon-catalog';
import {runSheetsRibbonCommand,type SheetsRibbonCallbacks} from './sheets-ribbon-commands';
import type {SheetViewState} from './SheetViewControls';
import type {SheetCellFormat,SheetFormatPatch} from './sheets-format';
export type SheetsRibbonConnectedProps={tab:string;view:SheetViewState;filterActive:boolean;blocked:boolean;callbacks:SheetsRibbonCallbacks;cellFormat?:SheetCellFormat};
/** One source-catalog ribbon; real commands retain their existing editing transaction handlers. */
export function SheetsRibbonConnected({tab,view,filterActive,blocked,callbacks,cellFormat={}}:SheetsRibbonConnectedProps){
 const activeTab=sheetsRibbonTabs.includes(tab as SheetsRibbonTab)?tab as SheetsRibbonTab:'Home';
 const disabled=blocked||!callbacks.format;
 const dispatch=(id:string)=>{if(!blocked)runSheetsRibbonCommand(id,callbacks,cellFormat)};
 const patch=(value:SheetFormatPatch)=>{if(!disabled)callbacks.format?.(value)};
 return <SheetsRibbon tab={activeTab} view={view} filterActive={filterActive} blocked={blocked} onCommand={dispatch}
  isChecked={id=>id==='sheets.bold'?!!cellFormat.bold:id==='sheets.italic'?!!cellFormat.italic:id==='sheets.underline'?!!cellFormat.underline:id==='sheets.align.left-align'?(cellFormat.align??'left')==='left':id==='sheets.align.center-align'?cellFormat.align==='center':id==='sheets.align.right-align'?cellFormat.align==='right':undefined}
  renderControl={item=>{
   if(item.id==='sheets.font-family'||item.id==='sheets.font-size'){
    const family=item.id==='sheets.font-family',current=family?(cellFormat.fontFamily??'Calibri'):String(cellFormat.fontSize??11);
    const choices=item.children??[];
    return <label className="sheets-font-field"><span>{item.label}</span><select aria-label={family?'Font family':'Font size'} disabled={disabled} value={current} onChange={event=>{const option=choices.find(child=>child.label===event.target.value);if(option)dispatch(option.id)}}>{!choices.some(child=>child.label===current)&&<option value={current}>{current}</option>}{choices.map(child=><option key={child.id} data-ribbon-command={child.id} value={child.label}>{child.label}</option>)}</select></label>;
   }
   if(item.id==='sheets.font-color'||item.id==='sheets.fill-color'){
    const fill=item.id==='sheets.fill-color';return <label className="sheets-font-field sheets-color-field"><span>{item.label}</span><i aria-hidden="true" style={{borderBottomColor:(fill?cellFormat.fill:cellFormat.color)??(fill?'#ffffff':'#000000')}}>{fill?<RibbonIcon name="PaintBucket" size={14}/>:<b>A</b>}</i><input aria-label={fill?'Fill color':'Font color'} type="color" disabled={disabled} value={(fill?cellFormat.fill:cellFormat.color)??(fill?'#ffffff':'#000000')} onChange={event=>patch(fill?{fill:event.target.value}:{color:event.target.value})}/></label>;
   }
   if(item.id==='sheets.number')return <label className="sheets-font-field"><span>Number Format</span><select aria-label="Number format" disabled={disabled} value={cellFormat.numberFormat??'General'} onChange={event=>dispatch('sheets.number.'+event.target.value.toLowerCase())}>{(item.children??[]).map(child=><option key={child.id} data-ribbon-command={child.id} disabled={['Accounting','Date'].includes(child.label)} value={child.label}>{child.label==='Currency'?'Currency (USD)':child.label}</option>)}</select></label>;
   return undefined;
  }}/>
}
