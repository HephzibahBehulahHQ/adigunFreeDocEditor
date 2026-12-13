import {sheetsContextCommand} from './sheets-context-catalog.ts';
import type {SheetCellFormat,SheetFormatPatch} from './sheets-format';
import {clearedSheetRange} from './sheets-clipboard.ts';
import type {SheetRange} from './sheets-selection';
import type {SheetAggregateFunction} from './sheets-autosum';
import type {SheetFillDirection} from './sheets-fill';
import type {SheetViewState} from './SheetViewControls';
import {sheetsRibbonCommand} from './sheets-ribbon-catalog.ts';
export type SheetsRibbonCallbacks={
 format?:(patch:SheetFormatPatch)=>unknown;
 clipboard:(operation:'copy'|'cut'|'paste')=>unknown;
 aggregate:(operation:SheetAggregateFunction)=>unknown;
 fill:(direction:SheetFillDirection)=>unknown;
 sort:(direction:'asc'|'desc')=>unknown;
 filter:()=>unknown;
 duplicates:()=>unknown;
 find:(operation:'find'|'replace'|'goto'|'all')=>unknown;
 view:()=>SheetViewState;
 changeView:(patch:Partial<SheetViewState>)=>unknown;
 zoom:()=>unknown;
 /** Must capture the current document/range and use the existing history transaction. */
 clearContents:()=>unknown;
 insertRows?:()=>unknown;
 pasteValues?:()=>unknown;
 clearFormats?:()=>unknown;
 clearAll?:()=>unknown;
 /** Real calculation is reactive; this command must commit/focus the formula/grid input. */
 calculate:()=>unknown;
 unavailable:(label:string,reason:string)=>unknown;
};
/** Unconnected choices request a truthful feature panel; never simulate processing success. */
export function runSheetsRibbonCommand(id:string,callbacks:SheetsRibbonCallbacks,cellFormat:SheetCellFormat={}):boolean{
 const entry=sheetsRibbonCommand(id)??sheetsContextCommand(id);if(!entry)return false;
 const command=id.replace(/^sheets\./,'');
 const patch=sheetRibbonFormatPatch(command,cellFormat);
 if(patch&&callbacks.format){callbacks.format(patch);return true;}
 if(command==='autosum'){callbacks.aggregate('SUM');return true;}
 if(command==='fill'){callbacks.fill('down');return true;}
 if(command==='sort-filter'){callbacks.sort('asc');return true;}
 if(command==='find-select'){callbacks.find('find');return true;}
 if(command==='insert.sheet-rows'&&callbacks.insertRows){callbacks.insertRows();return true;}
 if(command==='paste-values'&&callbacks.pasteValues){callbacks.pasteValues();return true;}
 if(command==='paste-menu'){callbacks.clipboard('paste');return true;}
 if(command==='clipboard.copy-action'){callbacks.clipboard('copy');return true;}
 if(command==='clipboard.copy'||command==='clipboard.cut'||command==='clipboard.paste'){callbacks.clipboard(command.split('.')[1] as 'copy'|'cut'|'paste');return true;}
 if(command.startsWith('sum.')||command.startsWith('function-insert.')){callbacks.aggregate(command.split('.')[1] as SheetAggregateFunction);return true;}
 if(command.startsWith('fill.')){callbacks.fill(command.slice(5) as SheetFillDirection);return true;}
 if(command==='sort.asc'||command==='sort.desc'){callbacks.sort(command.slice(5) as 'asc'|'desc');return true;}
 if(command==='filter'){callbacks.filter();return true;}
 if(command==='duplicates'){callbacks.duplicates();return true;}
 if(command.startsWith('find.')){callbacks.find(command.slice(5) as 'find'|'replace'|'goto'|'all');return true;}
 if((command==='clear.formats'||command==='font.clear-formats')&&callbacks.clearFormats){callbacks.clearFormats();return true;}
 if(command==='clear.all'&&callbacks.clearAll){callbacks.clearAll();return true;}
 if(command==='context.clear'||command==='clear.contents'){callbacks.clearContents();return true;}
 if(command==='calculate'){callbacks.calculate();return true;}
 if(command==='view.unfreeze'){callbacks.changeView({freezeTopRow:false});return true;}
 if(command==='view.freeze-top-command'){callbacks.changeView({freezeTopRow:true});return true;}
 if(command==='view.zoom'){callbacks.zoom();return true;}
 if(command==='view.100'){callbacks.changeView({zoom:100});return true;}
 if(command==='view.normal'){callbacks.changeView({});return true;}
 if(['view.gridlines','view.formulaBar','view.headings','view.freezeTopRow'].includes(command)){const property=command.slice(5) as 'gridlines'|'formulaBar'|'headings'|'freezeTopRow';callbacks.changeView({[property]:!callbacks.view()[property]});return true;}
 callbacks.unavailable(entry.label,sheetsRibbonGap(command));return false;
}
export function sheetsRibbonGap(command:string){
 if(command.startsWith('tools.'))return 'Supplemental shared-suite control. Macro execution, macro security policy and add-in loading are not implemented. No code was executed or installed.';
 if(command.startsWith('premium.'))return 'Supplemental shared-suite control. This spreadsheet conversion, OCR or recording engine is not implemented. No converted output or paid-service success is simulated.';
 if(command.startsWith('ai.'))return 'Adigun AI spreadsheet processing needs a configured service and editable range-result validation. No request or data upload has been made.';
 if(/^(comment|track|protect)/.test(command))return 'Worksheet comments, revision tracking and protection are not implemented in the current workbook model. No permission or file changes were made.';
 if(/^(margins|orientation|paper|print|breaks|background|page-setup|scale|settings)/.test(command))return 'Worksheet print layout and pagination are not implemented. No print settings were changed.';
 if(/^(function|math-function|financial|logical|text-functions|date-time)/.test(command))return 'This function-selection command is not implemented. SUM, AVERAGE, COUNT, MIN, MAX, ABS and ROUND formulas can be typed directly in cells; the five aggregate buttons insert real formulas.';
 if(command==='pivot'||command==='chart'||command.startsWith('chart.')||command==='sparklines')return 'Pivot tables, chart objects and sparklines need a persistent workbook object model. No chart or table was created.';
 return 'This spreadsheet command is not implemented in the current cell-content model. Your cells remain unchanged. Available commands include clipboard, aggregate formulas, fill, clear contents, sorting, filters, duplicate removal, find/replace and view settings.';
}
export function planSheetsRibbonClear(cells:Record<string,string>,range:SheetRange){return {cells:clearedSheetRange({cells,range}),range:{...range}};}

/** Maps only implemented presentation commands; explicit false/defaults override inherited CSS. */
export function sheetRibbonFormatPatch(command:string,current:SheetCellFormat={}):SheetFormatPatch|undefined{
 if(['bold','italic','underline'].includes(command)){const key=command as 'bold'|'italic'|'underline';return {[key]:!current[key]};}
 const fonts:Record<string,SheetCellFormat['fontFamily']>={'calibri':'Calibri','arial':'Arial','times-new-roman':'Times New Roman','cambria':'Cambria','courier-new':'Courier New'};
 if(command.startsWith('font.')&&fonts[command.slice(5)])return {fontFamily:fonts[command.slice(5)]};
 if(/^size\.(8|9|10|11|12|14|16|18|20|24|28|36|48|72)$/.test(command))return {fontSize:Number(command.slice(5))};
 const colors:Record<string,string>={automatic:'#000000',black:'#000000',white:'#ffffff',red:'#ff0000',yellow:'#ffff00',green:'#008000',blue:'#0000ff',purple:'#800080'};
 if(command.startsWith('font-color.')&&colors[command.slice(11)])return {color:colors[command.slice(11)]};
 if(command==='border.all-borders')return {borderSides:15};
 if(command==='border.none')return {borderSides:null};
 if(command==='fill-color.no-fill')return {fill:null};
 if(command.startsWith('fill-color.')&&colors[command.slice(11)])return {fill:colors[command.slice(11)]};
 const aligns:Record<string,'left'|'center'|'right'>={'align.left-align':'left','align.center-align':'center','align.right-align':'right'};
 if(aligns[command])return {align:aligns[command]};
 const modes:Record<string,SheetCellFormat['numberFormat']>={'number.general':'General','number.number':'Number','number.currency':'Currency','number.percentage':'Percentage',currency:'Currency',percent:'Percentage'};
 if(modes[command])return {numberFormat:modes[command]};
 if(command==='decimal-increase'||command==='decimal-decrease'){const mode=current.numberFormat??'General',initial=current.decimals??(mode==='Percentage'?0:2);return {decimals:Math.max(0,Math.min(10,initial+(command==='decimal-increase'?1:-1))),...(mode==='General'?{numberFormat:'Number' as const}:{})};}
 return undefined;
}
