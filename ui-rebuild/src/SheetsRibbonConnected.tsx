import {SheetsFormatSettingsApply} from './SheetsFormatSettingsApply';
import type {SheetFormatSettingsBinding} from './sheets-format-settings';
import {SheetsFeatureOptions} from './SheetsFeatureOptions';
import {sheetFormatPanelTab} from './SheetsCellFormatOptions';
import {SheetsContextHost} from './SheetsContextHost';
import type {SheetRange} from './sheets-selection';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {RibbonIcon} from './OfficeRibbon';
import {SheetsRibbon} from './SheetsRibbon';
import {sheetsRibbonTabs,type SheetsRibbonTab} from './sheets-ribbon-catalog';
import {runSheetsRibbonCommand,type SheetsRibbonCallbacks} from './sheets-ribbon-commands';
import type {SheetViewState} from './SheetViewControls';
import type {SheetCellFormat,SheetFormatPatch} from './sheets-format';
export type SheetsRibbonConnectedProps={tab:string;view:SheetViewState;filterActive:boolean;blocked:boolean;callbacks:SheetsRibbonCallbacks;cellFormat?:SheetCellFormat;collapsed?:boolean;range?:SheetRange;onSelectRange?:(range:SheetRange)=>void;formatSettings?:SheetFormatSettingsBinding};
/** One source-catalog ribbon; real commands retain their existing editing transaction handlers. */
export function SheetsRibbonConnected({tab,view,filterActive,blocked,callbacks,cellFormat={},collapsed=false,range,onSelectRange,formatSettings}:SheetsRibbonConnectedProps){
 const [placeholder,setPlaceholder]=useState<{label:string;reason:string}|null>(null);const placeholderClose=useRef<HTMLButtonElement>(null),returnFocus=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(!placeholder)return;placeholderClose.current?.focus();const handle=(event:KeyboardEvent)=>{if((event.ctrlKey||event.metaKey)&&['z','y','f','h','s'].includes(event.key.toLowerCase())){event.preventDefault();event.stopPropagation();return}if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setPlaceholder(null);(returnFocus.current?.isConnected?returnFocus.current:document.querySelector<HTMLButtonElement>('.ribbon-menu nav .selected'))?.focus()}else if(event.key==='Tab'){event.preventDefault();event.stopPropagation();const controls=Array.from(placeholderClose.current?.closest('section')?.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]),input:not([readonly]):not(:disabled),select:not(:disabled)')??[]).filter(control=>control.tabIndex>=0);const index=controls.indexOf(document.activeElement as HTMLElement);controls[(index+(event.shiftKey?-1:1)+controls.length)%controls.length]?.focus()}};window.addEventListener('keydown',handle,true);return()=>window.removeEventListener('keydown',handle,true)},[placeholder]);
 useEffect(()=>{if(blocked)setPlaceholder(null)},[blocked]);
 useEffect(()=>{const dismiss=()=>{if(location.hash!=='#studio')setPlaceholder(null)};window.addEventListener('hashchange',dismiss);return()=>window.removeEventListener('hashchange',dismiss)},[]);
 const closePlaceholder=()=>{setPlaceholder(null);(returnFocus.current?.isConnected?returnFocus.current:document.querySelector<HTMLButtonElement>('.ribbon-menu nav .selected'))?.focus()};
 const unavailable=(label:string,reason:string)=>{returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;setPlaceholder({label,reason})};
 const activeTab=sheetsRibbonTabs.includes(tab as SheetsRibbonTab)?tab as SheetsRibbonTab:'Home';
 const disabled=blocked||!callbacks.format;
 const dispatch=(id:string)=>{if(!blocked)runSheetsRibbonCommand(id,{...callbacks,unavailable},cellFormat)};
 const patch=(value:SheetFormatPatch)=>{if(!disabled)callbacks.format?.(value)};
 return <>{!collapsed&&<SheetsRibbon tab={activeTab} view={view} filterActive={filterActive} blocked={blocked} onCommand={dispatch}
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
   if(item.id==='sheets.number')return <label className="sheets-font-field"><span>Number Format</span><select aria-label="Number format" disabled={disabled} value={cellFormat.numberFormat??'General'} onChange={event=>{const option=item.children?.find(child=>child.label===event.target.value);if(option)dispatch(option.id)}}>{(item.children??[]).map(child=><option key={child.id} data-ribbon-command={child.id} disabled={!['General','Number','Currency','Percentage','More Number Formats…'].includes(child.label)} value={child.label}>{child.label==='Currency'?'Currency (USD)':child.label}</option>)}</select></label>;
   return undefined;
  }}/>}{range&&onSelectRange&&<SheetsContextHost range={range} onSelectRange={onSelectRange} blocked={blocked} onCommand={dispatch} onFormat={patch} cellFormat={cellFormat}/>}{placeholder&&createPortal(<div className="sheets-feature-backdrop"><section role="dialog" aria-modal="true" aria-labelledby="sheets-feature-title" className={'sheets-feature-panel'+(sheetFormatPanelTab(placeholder.label)?' sheets-native-format-dialog':'')}><h2 id="sheets-feature-title">{sheetFormatPanelTab(placeholder.label)?'Format Cells':placeholder.label}</h2>{!sheetFormatPanelTab(placeholder.label)&&<label className="sheets-feature-selection">Selection<input aria-label="Feature selection" readOnly value={document.querySelector<HTMLInputElement>('[aria-label="Name box"]')?.value??''}/></label>}{formatSettings&&sheetFormatPanelTab(placeholder.label)?<SheetsFormatSettingsApply key={placeholder.label} binding={formatSettings} initialTab={sheetFormatPanelTab(placeholder.label)!} blocked={blocked} sample={range?document.querySelector<HTMLInputElement>('[aria-label="Cell '+range.anchor+'"]')?.value??'':''} onClose={closePlaceholder} cancelRef={placeholderClose}/>:<><SheetsFeatureOptions label={placeholder.label} cellFormat={cellFormat} sample={range?document.querySelector<HTMLInputElement>('[aria-label="Cell '+range.anchor+'"]')?.value??'':''}/><div className="sheets-feature-actions"><button disabled>{sheetFormatPanelTab(placeholder.label)?'OK':'Apply'}</button><button ref={placeholderClose} onClick={closePlaceholder}>{sheetFormatPanelTab(placeholder.label)?'Cancel':'Close'}</button></div></>}</section></div>,document.body)}</>
}
