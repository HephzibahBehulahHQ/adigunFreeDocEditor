import {normalizeSheetFormats,type SheetFormats,type SheetCellFormat} from './sheets-format.ts';
import {normalizeSheetWorkbook,inferSheetCellType,type SheetWorksheet} from './sheets-workbook.ts';
export type SheetCells=Record<string,string>;
export type SheetHistoryMetadata=Pick<SheetWorksheet,'cellTypes'|'formulaCaches'|'formatCodes'>;
type Change={key:string;before:string|undefined;after:string|undefined};
type FormatChange={key:string;before:SheetCellFormat|undefined;after:SheetCellFormat|undefined};
type MetadataChange={before:SheetHistoryMetadata|undefined;after:SheetHistoryMetadata|undefined};
type Entry={changes:Change[];formatChanges:FormatChange[];metadataChange?:MetadataChange;group:number|null};
export const sheetHistoryLimits={entries:100,units:4*1024*1024} as const;
function snapshot(cells:SheetCells):SheetCells{return Object.freeze(Object.assign(Object.create(null),cells))}
function formatSnapshot(formats:SheetFormats):SheetFormats{const normalized=normalizeSheetFormats(formats);for(const key of Object.keys(normalized))Object.freeze(normalized[key]);return Object.freeze(normalized)}
const encoded=(format:SheetCellFormat|undefined)=>format===undefined?'':JSON.stringify(format);
const encodedMetadata=(metadata:SheetHistoryMetadata|undefined)=>metadata===undefined?'':JSON.stringify(metadata);
const ordered=(keys:string[])=>keys.sort((a,b)=>Number(a.slice(1))-Number(b.slice(1))||a.charCodeAt(0)-b.charCodeAt(0));
function metadataSnapshot(value:SheetHistoryMetadata|undefined,cells:SheetCells,formats:SheetFormats):SheetHistoryMetadata|undefined{
 if(value===undefined)return undefined;
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value))||Object.getOwnPropertySymbols(value).length)throw Error('Sheet history metadata must be a plain data object.');
 const raw:Record<string,unknown>=Object.create(null);for(const [key,descriptor]of Object.entries(Object.getOwnPropertyDescriptors(value))){if(!['cellTypes','formulaCaches','formatCodes'].includes(key)||!Object.hasOwn(descriptor,'value')||!descriptor.enumerable)throw Error('Sheet history metadata requires supported enumerable data properties.');raw[key]=descriptor.value}
 const sheet=normalizeSheetWorkbook({profile:'xlsx-bounded-v1',activeSheet:0,warnings:[],worksheets:[{id:'history',name:'Sheet1',state:'visible',cells,cellFormats:formats,cellTypes:raw.cellTypes,formulaCaches:raw.formulaCaches,...(raw.formatCodes!==undefined?{formatCodes:raw.formatCodes}:{})}]}).worksheets[0];
 const cellTypes:SheetHistoryMetadata['cellTypes']=Object.create(null),formulaCaches:SheetHistoryMetadata['formulaCaches']=Object.create(null),formatCodes:Record<string,string>=Object.create(null);
 for(const key of ordered(Object.keys(sheet.cellTypes)))cellTypes[key]=sheet.cellTypes[key];for(const key of ordered(Object.keys(sheet.formulaCaches)))formulaCaches[key]=Object.freeze({...sheet.formulaCaches[key]});for(const key of ordered(Object.keys(sheet.formatCodes??{})))formatCodes[key]=sheet.formatCodes![key];
 return Object.freeze({cellTypes:Object.freeze(cellTypes),formulaCaches:Object.freeze(formulaCaches),...(Object.keys(formatCodes).length?{formatCodes:Object.freeze(formatCodes)}:{})});
}
const weight=(entry:Entry)=>entry.changes.reduce((size,change)=>size+change.key.length+(change.before?.length??0)+(change.after?.length??0),0)+entry.formatChanges.reduce((size,change)=>size+change.key.length+encoded(change.before).length+encoded(change.after).length,0)+(entry.metadataChange?encodedMetadata(entry.metadataChange.before).length+encodedMetadata(entry.metadataChange.after).length:0);
function metadataCell(change:MetadataChange|undefined){if(!change)return undefined;for(const field of ['cellTypes','formatCodes','formulaCaches'] as const){const before=change.before?.[field]??{},after=change.after?.[field]??{};for(const key of ordered([...new Set([...Object.keys(before),...Object.keys(after)])]))if(JSON.stringify(before[key])!==JSON.stringify(after[key]))return key;}return undefined}
export class SheetHistory{
 private current:SheetCells;private currentFormats:SheetFormats;private currentMetadata:SheetHistoryMetadata|undefined;private entries:Entry[]=[];private index=0;private activeCell:string|null=null;private group=0;
 private readonly maxEntries:number;private readonly maxUnits:number;
 constructor(cells:SheetCells,limits:{entries?:number;units?:number}={},formats:SheetFormats={},metadata?:SheetHistoryMetadata){this.current=snapshot(cells);this.currentFormats=formatSnapshot(formats);this.currentMetadata=metadataSnapshot(metadata,this.current,this.currentFormats);this.maxEntries=limits.entries??sheetHistoryLimits.entries;this.maxUnits=limits.units??sheetHistoryLimits.units;if(!Number.isInteger(this.maxEntries)||this.maxEntries<1||this.maxEntries>sheetHistoryLimits.entries||!Number.isInteger(this.maxUnits)||this.maxUnits<1||this.maxUnits>sheetHistoryLimits.units)throw Error('Invalid sheet history bounds.')}
 get cells(){return this.current}get formats(){return this.currentFormats}get metadata(){return this.currentMetadata}get canUndo(){return this.index>0}get canRedo(){return this.index<this.entries.length}
 beginCell(key:string){if(this.activeCell!==key){this.activeCell=key;this.group++}}
 commit(){this.activeCell=null}
 editCell(key:string,value:string,metadata?:SheetHistoryMetadata){const next=Object.assign(Object.create(null),this.current);Object.defineProperty(next,key,{value,writable:true,enumerable:true,configurable:true});return this.apply(next,this.currentFormats,this.activeCell===key?this.group:null,metadata)?.cells}
 replaceCells(cells:SheetCells,metadata?:SheetHistoryMetadata){const result=this.apply(cells,this.currentFormats,null,metadata);this.commit();return result?.cells}
 replaceState(cells:SheetCells,formats:SheetFormats,metadata?:SheetHistoryMetadata){const result=this.apply(cells,formatSnapshot(formats),null,metadata);if(result)this.commit();return result}
 replaceFormats(formats:SheetFormats,metadata?:SheetHistoryMetadata){const result=this.apply(this.current,formatSnapshot(formats),null,metadata);if(result)this.commit();return result}
 replaceMetadata(metadata:SheetHistoryMetadata){const result=this.apply(this.current,this.currentFormats,null,metadata);if(result)this.commit();return result}
 private apply(cells:SheetCells,formats:SheetFormats,group:number|null,explicitMetadata?:SheetHistoryMetadata){
  const changes:Change[]=[];for(const key of new Set([...Object.keys(this.current),...Object.keys(cells)])){const before=Object.hasOwn(this.current,key)?this.current[key]:undefined,after=Object.hasOwn(cells,key)?cells[key]:undefined;if(after!==undefined&&typeof after!=='string')throw Error('Sheet cell contents must be text.');if(before!==after)changes.push({key,before,after})}
  const formatChanges:FormatChange[]=[];for(const key of new Set([...Object.keys(this.currentFormats),...Object.keys(formats)])){const before=this.currentFormats[key],after=formats[key];if(encoded(before)!==encoded(after))formatChanges.push({key,before,after})}
  let metadata=this.currentMetadata;
  if(explicitMetadata!==undefined)metadata=metadataSnapshot(explicitMetadata,cells,formats);
  else if(metadata&&(changes.length||formatChanges.length)){
   const types={...metadata.cellTypes},codes={...metadata.formatCodes};for(const change of changes){if(change.after===undefined)delete types[change.key];else types[change.key]=inferSheetCellType(change.after,metadata.formatCodes?.[change.key],metadata.cellTypes[change.key]);if(change.after===undefined&&!formats[change.key])delete codes[change.key];}
   for(const change of formatChanges)if(change.before?.numberFormat!==change.after?.numberFormat||change.before?.decimals!==change.after?.decimals)delete codes[change.key];
   metadata=metadataSnapshot({cellTypes:types,formulaCaches:{},formatCodes:codes},cells,formats);
  }
  const metadataChange=encodedMetadata(metadata)!==encodedMetadata(this.currentMetadata)?{before:this.currentMetadata,after:metadata}:undefined;
  if(!changes.length&&!formatChanges.length&&!metadataChange)return undefined;
  const kept=this.entries.slice(0,this.index),last=kept.at(-1),merge=group!==null&&last?.group===group&&!last.formatChanges.length&&!formatChanges.length;let entry:Entry={changes,formatChanges,metadataChange,group};
  if(merge){const combined=new Map(last.changes.map(change=>[change.key,{...change}]));for(const change of changes){const previous=combined.get(change.key);combined.set(change.key,previous?{...previous,after:change.after}:{...change})}const before=last.metadataChange?last.metadataChange.before:this.currentMetadata,combinedMetadata=encodedMetadata(before)!==encodedMetadata(metadata)?{before,after:metadata}:undefined;entry={group,formatChanges:[],metadataChange:combinedMetadata,changes:[...combined.values()].filter(change=>change.before!==change.after)};kept.pop()}
  if(weight(entry)>this.maxUnits)throw Error('Edit exceeds the current sheet undo payload limit. Keep a native copy and reduce the edit size.');
  if(entry.changes.length||entry.formatChanges.length||entry.metadataChange)kept.push(entry);while(kept.length>this.maxEntries||kept.reduce((size,item)=>size+weight(item),0)>this.maxUnits)kept.shift();
  // Publish only after every validation and budget check succeeds.
  this.entries=kept;this.index=kept.length;this.current=cells===this.current?this.current:snapshot(cells);this.currentFormats=formats;this.currentMetadata=metadata;
  return {cells:this.current,formats:this.currentFormats,cell:changes[0]?.key??formatChanges[0]?.key??metadataCell(metadataChange),...(metadata?{metadata}:{})};
 }
 private navigate(direction:'undo'|'redo'){
  const entry=direction==='undo'?this.entries[this.index-1]:this.entries[this.index];this.commit();if(!entry)return undefined;
  const next=Object.assign(Object.create(null),this.current),nextFormats=Object.assign(Object.create(null),this.currentFormats);
  for(const change of entry.changes){const value=direction==='undo'?change.before:change.after;if(value===undefined)delete next[change.key];else Object.defineProperty(next,change.key,{value,writable:true,enumerable:true,configurable:true})}
  for(const change of entry.formatChanges){const value=direction==='undo'?change.before:change.after;if(value===undefined)delete nextFormats[change.key];else nextFormats[change.key]=value}
  this.index+=direction==='undo'?-1:1;this.current=entry.changes.length?snapshot(next):this.current;this.currentFormats=entry.formatChanges.length?formatSnapshot(nextFormats):this.currentFormats;if(entry.metadataChange)this.currentMetadata=direction==='undo'?entry.metadataChange.before:entry.metadataChange.after;return {cells:this.current,formats:this.currentFormats,cell:entry.changes[0]?.key??entry.formatChanges[0]?.key??metadataCell(entry.metadataChange),...(this.currentMetadata?{metadata:this.currentMetadata}:{})};
 }
 undo(){return this.navigate('undo')}redo(){return this.navigate('redo')}
}
