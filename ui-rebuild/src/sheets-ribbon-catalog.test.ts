import test from 'node:test';
import assert from 'node:assert/strict';
import {sheetsRibbonCatalog,sheetsRibbonTabs,sheetsRibbonLeaves} from './sheets-ribbon-catalog.ts';
import {runSheetsRibbonCommand,planSheetsRibbonClear,type SheetsRibbonCallbacks} from './sheets-ribbon-commands.ts';
test('Sheets preserves source tabs and aggregate/border/chart dropdown choices',()=>{
 assert.deepEqual(sheetsRibbonTabs,['Home','Insert','Page Layout','Formulas','Data','Review','View','Tools','Premium','Adigun AI']);
 const leaves=(tab:typeof sheetsRibbonTabs[number])=>sheetsRibbonCatalog[tab].flatMap(group=>sheetsRibbonLeaves(group.items));
 for(const name of ['Sum','Average','Count Numbers','Max','Min','All Borders','Outside Borders','Bottom Double','No Border'])assert.ok(leaves('Home').some(item=>item.label===name),name);
 for(const name of ['Column','Line','Pie','Bar'])assert.ok(leaves('Insert').some(item=>item.label===name),name);
 for(const tab of sheetsRibbonTabs)assert.ok(sheetsRibbonCatalog[tab].length,tab+' needs reference commands');
});
test('clear contents preserves unrelated cells and does not mutate source',()=>{
 const cells={A1:'Name',A2:'=SUM(B1:B2)',B1:'17',C1:'keep'};const plan=planSheetsRibbonClear(cells,{anchor:'B1',focus:'A2'});
 assert.equal(plan.cells.A1,'');assert.equal(plan.cells.A2,'');assert.equal(plan.cells.B1,'');assert.equal(plan.cells.C1,'keep');assert.equal(cells.A1,'Name');
});
test('routing distinguishes genuine edits from missing engine explanations',()=>{
 const events:unknown[]=[];const cb:SheetsRibbonCallbacks={clipboard:v=>events.push(v),aggregate:v=>events.push(v),fill:v=>events.push(v),sort:v=>events.push(v),filter:()=>events.push('filter'),duplicates:()=>events.push('duplicates'),find:v=>events.push(v),view:()=>({gridlines:true,formulaBar:true,headings:true,freezeTopRow:false,zoom:100}),changeView:v=>events.push(v),zoom:()=>events.push('zoom'),clearContents:()=>events.push('clear'),calculate:()=>events.push('calculate'),unavailable:(label,reason)=>events.push({label,reason})};
 assert.equal(runSheetsRibbonCommand('sheets.sum.AVERAGE',cb),true);assert.equal(runSheetsRibbonCommand('sheets.view.gridlines',cb),true);assert.equal(runSheetsRibbonCommand('sheets.clear.contents',cb),true);
 assert.deepEqual(events,['AVERAGE',{gridlines:false},'clear']);
 assert.equal(runSheetsRibbonCommand('sheets.bold',cb),false);assert.match((events[3] as {reason:string}).reason,/not implemented/);
 assert.equal(runSheetsRibbonCommand('sheets.unknown',cb),false);
});
test('all numbered command placements are unique within each tab and have labels',()=>{
 for(const tab of sheetsRibbonTabs){const seen=new Set<string>();const visit=(items:typeof sheetsRibbonCatalog.Home[number]['items'])=>{for(const entry of items){assert.ok(entry.id.startsWith('sheets.'));assert.ok(entry.label.trim());assert.ok(!seen.has(entry.id),tab+'/'+entry.id);seen.add(entry.id);if(entry.children)visit(entry.children);}};for(const group of sheetsRibbonCatalog[tab])visit([...group.items,...(group.launcher?[group.launcher]:[])]);}
});

test('Paste main split action dispatches the genuine asynchronous clipboard handler',()=>{
 const events:string[]=[];const callbacks={clipboard:(operation:string)=>events.push(operation)} as unknown as SheetsRibbonCallbacks;
 assert.equal(runSheetsRibbonCommand('sheets.paste-menu',callbacks),true);
 assert.equal(runSheetsRibbonCommand('sheets.clipboard.paste',callbacks),true);
 assert.deepEqual(events,['paste','paste']);
 const paste=sheetsRibbonCatalog.Home[0].items.find(item=>item.id==='sheets.paste-menu')!;assert.equal(paste.kind,'split');assert.ok(paste.children?.some(item=>item.id==='sheets.clipboard.paste'));
});
test('single-ribbon split primary commands retain real existing callbacks',()=>{
 const events:string[]=[];const cb={aggregate:(value:string)=>events.push(value),fill:(value:string)=>events.push(value),sort:(value:string)=>events.push(value),find:(value:string)=>events.push(value)} as unknown as SheetsRibbonCallbacks;
 for(const id of ['autosum','fill','sort-filter','find-select'])assert.equal(runSheetsRibbonCommand('sheets.'+id,cb),true);
 assert.deepEqual(events,['SUM','down','asc','find']);
});

test('real format dispatch preserves explicit false/defaults and bounds decimal changes without enabling unsupported modes',()=>{
 const patches:unknown[]=[],missing:unknown[]=[];
 const callbacks={format:(patch:unknown)=>patches.push(patch),unavailable:(label:string)=>missing.push(label)} as unknown as SheetsRibbonCallbacks;
 for(const [id,current,expected] of [
  ['bold',{bold:true},{bold:false}],['italic',{}, {italic:true}],['underline',{underline:true},{underline:false}],
  ['font.times-new-roman',{}, {fontFamily:'Times New Roman'}],['size.24',{}, {fontSize:24}],
  ['font-color.automatic',{}, {color:'#000000'}],['fill-color.no-fill',{}, {fill:null}],['fill-color.white',{}, {fill:'#ffffff'}],
  ['align.left-align',{align:'right'}, {align:'left'}],['align.center-align',{}, {align:'center'}],['align.right-align',{}, {align:'right'}],
  ['number.general',{numberFormat:'Currency'}, {numberFormat:'General'}],['currency',{}, {numberFormat:'Currency'}],['percent',{}, {numberFormat:'Percentage'}],
  ['decimal-increase',{numberFormat:'Percentage'}, {decimals:1}],['decimal-increase',{numberFormat:'Number',decimals:10}, {decimals:10}],
  ['decimal-decrease',{numberFormat:'Number',decimals:0}, {decimals:0}],['decimal-decrease',{}, {decimals:1,numberFormat:'Number'}]
 ] as const){assert.equal(runSheetsRibbonCommand('sheets.'+id,callbacks,current),true,id);assert.deepEqual(patches.at(-1),expected,id)}
 for(const id of ['number.accounting','number.date','comma'])assert.equal(runSheetsRibbonCommand('sheets.'+id,callbacks),false);
 assert.equal(missing.length,3);
});
test('photographed desktop clipboard order and nested choice routes remain inspectable',()=>{
 const group=sheetsRibbonCatalog.Home.find(group=>group.id==='sheets.clipboard')!;assert.deepEqual(group.items.map(i=>i.label),['Format Painter','Paste','Cut','Copy']);const paste=group.items.find(i=>i.id==='sheets.paste-menu')!;assert.deepEqual(paste.children?.map(i=>i.label),['Paste','Keep Source Formatting','Values','Formulas','No Border','Transpose','Paste as Picture','Keep Text Only','Paste Special…']);const copy=group.items.find(i=>i.id==='sheets.clipboard.copy')!;assert.equal(copy.kind,'split');assert.deepEqual(copy.children?.map(i=>i.label),['Copy','Copy as Picture…']);const events:string[]=[];const cb={clipboard:(v:string)=>events.push(v),pasteValues:()=>events.push('values')} as unknown as SheetsRibbonCallbacks;runSheetsRibbonCommand('sheets.clipboard.copy-action',cb);assert.deepEqual(events,['copy']);assert.equal(paste.children?.find(item=>item.id==='sheets.paste.special')?.children,undefined);
});

test('source-backed Icon Sets and Data Bars expose grouped preset galleries without enabling conditional processing',()=>{
 const conditional=sheetsRibbonCatalog.Home.flatMap(group=>group.items).find(item=>item.id==='sheets.conditional')!;
 const icons=conditional.children!.find(item=>item.id==='sheets.icon-sets')!,bars=conditional.children!.find(item=>item.id==='sheets.data-bars')!;
 assert.equal(icons.menuColumns,2);assert.equal(icons.children!.length,21);assert.deepEqual(icons.children!.filter(item=>item.headingBefore).map(item=>item.headingBefore),['Directional','Shapes','Indicators','Ratings']);
 assert.equal(bars.menuColumns,3);assert.equal(bars.children!.length,13);assert.deepEqual(bars.children!.filter(item=>item.headingBefore).map(item=>item.headingBefore),['Gradient Fill','Solid Fill']);
 for(const id of ['blue','green','red','orange','purple'])assert.ok(bars.children!.some(item=>item.id==='sheets.bars.'+id));
 const events:string[]=[];const cb={unavailable:(label:string)=>events.push(label)} as unknown as SheetsRibbonCallbacks;
 for(const entry of [...icons.children!,...bars.children!]){assert.equal(!!entry.implemented,false);assert.equal(runSheetsRibbonCommand(entry.id,cb),false)}assert.equal(events.length,34);
});

test('official conditional formatting, splitting and freeze paths are fully inspectable within declared source profile',()=>{
 const home=sheetsRibbonCatalog.Home.flatMap(g=>g.items),conditional=home.find(i=>i.id==='sheets.conditional')!;assert.deepEqual(conditional.children?.map(i=>i.label),['Highlight Cells Rules','Top/Bottom Rules','Data Bars','Color Scales','Icon Sets','New Rule…','Clear Rules','Manage Rules…']);assert.deepEqual(conditional.children?.find(i=>i.id==='sheets.top-bottom')?.children?.map(i=>i.label),['Top 10 Items…','Top 10%…','Bottom 10 Items…','Bottom 10%…','Above Average…','Below Average…','More Rules…']);assert.equal(conditional.children?.find(i=>i.id==='sheets.color-scales')?.children?.length,13);assert.equal(home.find(i=>i.id==='sheets.sort-filter')?.children?.some(i=>i.label==='Custom Sort…'),true);const split=sheetsRibbonCatalog.Data.flatMap(g=>g.items).find(i=>i.id==='sheets.text-columns');assert.deepEqual(split?.children?.map(i=>i.label),['Smart Split Columns','Delimiter','Text Type','By keyword','Fixed Width']);const views:unknown[]=[];const cb={changeView:(v:unknown)=>views.push(v),clearFormats:()=>views.push('formats')} as unknown as SheetsRibbonCallbacks;runSheetsRibbonCommand('sheets.view.freeze-top-command',cb);runSheetsRibbonCommand('sheets.view.unfreeze',cb);runSheetsRibbonCommand('sheets.font.clear-formats',cb);assert.deepEqual(views,[{freezeTopRow:true},{freezeTopRow:false},'formats']);
});

test('held Format Cells source routes preserve known border/number choices and alignment launcher',()=>{const home=sheetsRibbonCatalog.Home.flatMap(group=>group.items),borders=home.find(item=>item.id==='sheets.borders')!,number=home.find(item=>item.id==='sheets.number')!;assert.equal(borders.children!.length,17);assert.deepEqual(number.children!.map(item=>item.label),['General','Number','Currency','Accounting','Short Date','Long Date','Time','Percentage','Fraction','Scientific','Text','More Number Formats…']);assert.equal(sheetsRibbonCatalog.Home.find(group=>group.id==='sheets.alignment')!.launcher!.id,'sheets.format-cells.alignment');});
