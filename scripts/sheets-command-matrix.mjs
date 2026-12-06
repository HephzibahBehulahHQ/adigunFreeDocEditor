import {writeFileSync} from 'node:fs';
import {sheetsRibbonInventory,sheetsRibbonCommand} from '../ui-rebuild/src/sheets-ribbon-catalog.ts';
import {sheetRibbonFormatPatch} from '../ui-rebuild/src/sheets-ribbon-commands.ts';
const entries=sheetsRibbonInventory().flatMap(tab=>tab.groups.flatMap(group=>group.items.map(item=>{
 const key=item.id.replace(/^sheets\./,''),format=!!sheetRibbonFormatPatch(key,{}),clear=['clear.contents','clear.formats','clear.all'].includes(key),known=!!sheetsRibbonCommand(item.id)?.implemented||format;
 const unavailable=/^(ai\.|tools\.|premium\.)/.test(key);
 const status=item.menu?'partial':unavailable?'unavailable':clear?'working':known?'partial':'unavailable';
 return {...item,tab:tab.label,group:group.label,status,scope:item.menu?'Menu hierarchy is inspectable; child processing status is separate.':clear?'Direct contents/formats within A1–Z100; inherited row/table CSS remains.':format?'Native direct cell formatting subset; no XLSX formatting export.':known?'Existing bounded implementation; full WPS compatibility remains open.':'Processing engine is unavailable; retained visible control reports its limitation.',testEvidence:clear?['ui-rebuild/src/sheets-clear.test.ts','ui-rebuild/tests/browser-sheets-clear.mjs']:format?['ui-rebuild/tests/browser-sheets-format.mjs']:known?['docs/rebuild/SHEETS_RIBBON_HANDOFF.md']:[],liveEvidence:null};
})));
writeFileSync(new URL('../docs/rebuild/SHEETS_COMMAND_STATUS.json',import.meta.url),JSON.stringify({scope:'Complete placed Sheets command inventory. Counts establish coverage, not parity. working means declared bounded profile only; partial/unavailable explicitly remain. AI paused. Live verification is performed by root publisher; null is not a live claim.',entries})+'\n');
