import {sheetGridLimits,sheetBoundsLabel} from './sheets-limits.ts';
import {sheetCell} from './sheets-selection.ts';
export type SheetSearchOptions={matchCase?:boolean;wholeCell?:boolean};
export type SheetSearchMatch={key:string;count:number;units:number};
export const sheetSearchLimits={query:1024,replacement:65536,units:4*1024*1024,occurrences:100000} as const;
function textInput(text:string,limit:number,label:string){if(typeof text!=='string'||text.length>limit||Array.from(text).some(char=>{const code=char.codePointAt(0)!;return code>=0xd800&&code<=0xdfff}))throw Error(`${label} exceeds its limit or contains invalid Unicode.`)}
function pattern(query:string,options:SheetSearchOptions){return new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),options.matchCase?'gu':'giu')}
function sourceUnits(cells:Record<string,string>){let units=0;for(let row=1;row<=sheetGridLimits.rows;row++)for(let column=0;column<sheetGridLimits.columns;column++){const value=cells[String.fromCharCode(65+column)+row]??'';if(typeof value!=='string')throw Error('Search requires text cell contents.');units+=value.length;if(units>sheetSearchLimits.units)throw Error('Search exceeds the current 4 Mi UTF-16 unit worksheet text limit.')}return units}
export function findSheetMatches(cells:Record<string,string>,query:string,options:SheetSearchOptions={}):SheetSearchMatch[]{
 textInput(query,sheetSearchLimits.query,'Find text');if(!query)return [];sourceUnits(cells);const regex=pattern(query,options),matches:SheetSearchMatch[]=[];let total=0;
 for(let row=1;row<=sheetGridLimits.rows;row++)for(let column=0;column<sheetGridLimits.columns;column++){const key=String.fromCharCode(65+column)+row,value=cells[key]??'';regex.lastIndex=0;let count=0,units=0,match:RegExpExecArray|null;
  while((match=regex.exec(value))){if(options.wholeCell&&(match.index!==0||match[0].length!==value.length))break;count++;units+=match[0].length;if(++total>sheetSearchLimits.occurrences)throw Error('Search exceeds the current 100,000 occurrence limit. Narrow the query.');if(options.wholeCell)break}
  if(count)matches.push({key,count,units});
 }return matches;
}
const order=(key:string)=>{const cell=sheetCell(key);if(!cell)throw Error('Search navigation requires a cell within '+sheetBoundsLabel+'.');return (cell.row-1)*sheetGridLimits.columns+cell.column};
export function nextSheetMatch(matches:SheetSearchMatch[],current:string,direction:1|-1){if(!matches.length)return undefined;const index=matches.findIndex(match=>match.key===current);if(index>=0)return matches[(index+direction+matches.length)%matches.length].key;const at=order(current);return direction>0?(matches.find(match=>order(match.key)>at)??matches[0]).key:([...matches].reverse().find(match=>order(match.key)<at)??matches.at(-1)!).key}
export function replaceSheetMatches(cells:Record<string,string>,query:string,replacement:string,options:SheetSearchOptions={},target?:string){
 textInput(replacement,sheetSearchLimits.replacement,'Replacement text');if(target&&!sheetCell(target))throw Error('Replacement target must remain within '+sheetBoundsLabel+'.');const matches=findSheetMatches(cells,query,options).filter(match=>!target||match.key===target),regex=pattern(query,options);let units=sourceUnits(cells),count=0;const changed:string[]=[];
 for(const match of matches){units+=match.count*replacement.length-match.units;if(units>sheetSearchLimits.units)throw Error('Replacement would exceed the worksheet text limit. No cells changed.');count+=match.count}
 const next:Record<string,string>=Object.assign(Object.create(null),cells);for(const match of matches){const before=cells[match.key]??'';regex.lastIndex=0;const after=before.replace(regex,()=>replacement);if(before!==after){next[match.key]=after;changed.push(match.key)}}return {cells:next,count,changed};
}
