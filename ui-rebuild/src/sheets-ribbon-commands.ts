import {clearedSheetRange} from './sheets-clipboard.ts';
import type {SheetRange} from './sheets-selection';
import type {SheetAggregateFunction} from './sheets-autosum';
import type {SheetFillDirection} from './sheets-fill';
import type {SheetViewState} from './SheetViewControls';
import {sheetsRibbonCommand} from './sheets-ribbon-catalog.ts';
export type SheetsRibbonCallbacks={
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
 /** Real calculation is reactive; this command must commit/focus the formula/grid input. */
 calculate:()=>unknown;
 unavailable:(label:string,reason:string)=>unknown;
};
/** Never dispatch unsupported commands to generic panels or success messages. */
export function runSheetsRibbonCommand(id:string,callbacks:SheetsRibbonCallbacks):boolean{
 const entry=sheetsRibbonCommand(id);if(!entry)return false;
 const command=id.replace(/^sheets\./,'');
 if(command==='autosum'){callbacks.aggregate('SUM');return true;}
 if(command==='fill'){callbacks.fill('down');return true;}
 if(command==='sort-filter'){callbacks.sort('asc');return true;}
 if(command==='find-select'){callbacks.find('find');return true;}
 if(command==='paste-menu'){callbacks.clipboard('paste');return true;}
 if(command==='clipboard.copy'||command==='clipboard.cut'||command==='clipboard.paste'){callbacks.clipboard(command.split('.')[1] as 'copy'|'cut'|'paste');return true;}
 if(command.startsWith('sum.')||command.startsWith('function-insert.')){callbacks.aggregate(command.split('.')[1] as SheetAggregateFunction);return true;}
 if(command.startsWith('fill.')){callbacks.fill(command.slice(5) as SheetFillDirection);return true;}
 if(command==='sort.asc'||command==='sort.desc'){callbacks.sort(command.slice(5) as 'asc'|'desc');return true;}
 if(command==='filter'){callbacks.filter();return true;}
 if(command==='duplicates'){callbacks.duplicates();return true;}
 if(command.startsWith('find.')){callbacks.find(command.slice(5) as 'find'|'replace'|'goto'|'all');return true;}
 if(command==='clear.contents'){callbacks.clearContents();return true;}
 if(command==='calculate'){callbacks.calculate();return true;}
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
