import {normalizeSheetFormats,type SheetFormats,type SheetCellFormat} from './sheets-format.ts';
export type SheetCells=Record<string,string>;
type Change={key:string;before:string|undefined;after:string|undefined};
type FormatChange={key:string;before:SheetCellFormat|undefined;after:SheetCellFormat|undefined};
type Entry={changes:Change[];formatChanges:FormatChange[];group:number|null};
export const sheetHistoryLimits={entries:100,units:4*1024*1024} as const;
function snapshot(cells:SheetCells):SheetCells{return Object.freeze(Object.assign(Object.create(null),cells))}
function formatSnapshot(formats:SheetFormats):SheetFormats{const normalized=normalizeSheetFormats(formats);for(const key of Object.keys(normalized))Object.freeze(normalized[key]);return Object.freeze(normalized)}
const encoded=(format:SheetCellFormat|undefined)=>format===undefined?'':JSON.stringify(format);
const weight=(entry:Entry)=>entry.changes.reduce((size,change)=>size+change.key.length+(change.before?.length??0)+(change.after?.length??0),0)+entry.formatChanges.reduce((size,change)=>size+change.key.length+encoded(change.before).length+encoded(change.after).length,0);
export class SheetHistory{
 private current:SheetCells;private currentFormats:SheetFormats;private entries:Entry[]=[];private index=0;private activeCell:string|null=null;private group=0;
 private readonly maxEntries:number;private readonly maxUnits:number;
 constructor(cells:SheetCells,limits:{entries?:number;units?:number}={},formats:SheetFormats={}){this.current=snapshot(cells);this.currentFormats=formatSnapshot(formats);this.maxEntries=limits.entries??sheetHistoryLimits.entries;this.maxUnits=limits.units??sheetHistoryLimits.units;if(!Number.isInteger(this.maxEntries)||this.maxEntries<1||this.maxEntries>sheetHistoryLimits.entries||!Number.isInteger(this.maxUnits)||this.maxUnits<1||this.maxUnits>sheetHistoryLimits.units)throw Error('Invalid sheet history bounds.')}
 get cells(){return this.current}get formats(){return this.currentFormats}get canUndo(){return this.index>0}get canRedo(){return this.index<this.entries.length}
 beginCell(key:string){if(this.activeCell!==key){this.activeCell=key;this.group++}}
 commit(){this.activeCell=null}
 editCell(key:string,value:string){const next=Object.assign(Object.create(null),this.current);Object.defineProperty(next,key,{value,writable:true,enumerable:true,configurable:true});return this.apply(next,this.currentFormats,this.activeCell===key?this.group:null)?.cells}
 replaceCells(cells:SheetCells){const result=this.apply(cells,this.currentFormats,null);this.commit();return result?.cells}
 replaceState(cells:SheetCells,formats:SheetFormats){const result=this.apply(cells,formatSnapshot(formats),null);if(result)this.commit();return result}
 replaceFormats(formats:SheetFormats){const result=this.apply(this.current,formatSnapshot(formats),null);if(result)this.commit();return result}
 private apply(cells:SheetCells,formats:SheetFormats,group:number|null){
  const changes:Change[]=[];for(const key of new Set([...Object.keys(this.current),...Object.keys(cells)])){const before=Object.hasOwn(this.current,key)?this.current[key]:undefined,after=Object.hasOwn(cells,key)?cells[key]:undefined;if(after!==undefined&&typeof after!=='string')throw Error('Sheet cell contents must be text.');if(before!==after)changes.push({key,before,after})}
  const formatChanges:FormatChange[]=[];for(const key of new Set([...Object.keys(this.currentFormats),...Object.keys(formats)])){const before=this.currentFormats[key],after=formats[key];if(encoded(before)!==encoded(after))formatChanges.push({key,before,after})}
  if(!changes.length&&!formatChanges.length)return undefined;
  const kept=this.entries.slice(0,this.index),last=kept.at(-1),merge=group!==null&&last?.group===group&&!last.formatChanges.length&&!formatChanges.length;let entry:Entry={changes,formatChanges,group};
  if(merge){const combined=new Map(last.changes.map(change=>[change.key,{...change}]));for(const change of changes){const previous=combined.get(change.key);combined.set(change.key,previous?{...previous,after:change.after}:{...change})}entry={group,formatChanges:[],changes:[...combined.values()].filter(change=>change.before!==change.after)};kept.pop()}
  if(weight(entry)>this.maxUnits)throw Error('Edit exceeds the current sheet undo payload limit. Keep a native copy and reduce the edit size.');
  if(entry.changes.length||entry.formatChanges.length)kept.push(entry);while(kept.length>this.maxEntries||kept.reduce((size,item)=>size+weight(item),0)>this.maxUnits)kept.shift();
  // Publish only after every validation and budget check succeeds.
  this.entries=kept;this.index=kept.length;this.current=cells===this.current?this.current:snapshot(cells);this.currentFormats=formats;
  return {cells:this.current,formats:this.currentFormats,cell:changes[0]?.key??formatChanges[0]?.key};
 }
 private navigate(direction:'undo'|'redo'){
  const entry=direction==='undo'?this.entries[this.index-1]:this.entries[this.index];this.commit();if(!entry)return undefined;
  const next=Object.assign(Object.create(null),this.current),nextFormats=Object.assign(Object.create(null),this.currentFormats);
  for(const change of entry.changes){const value=direction==='undo'?change.before:change.after;if(value===undefined)delete next[change.key];else Object.defineProperty(next,change.key,{value,writable:true,enumerable:true,configurable:true})}
  for(const change of entry.formatChanges){const value=direction==='undo'?change.before:change.after;if(value===undefined)delete nextFormats[change.key];else nextFormats[change.key]=value}
  this.index+=direction==='undo'?-1:1;this.current=entry.changes.length?snapshot(next):this.current;this.currentFormats=entry.formatChanges.length?formatSnapshot(nextFormats):this.currentFormats;return {cells:this.current,formats:this.currentFormats,cell:entry.changes[0]?.key??entry.formatChanges[0]?.key};
 }
 undo(){return this.navigate('undo')}redo(){return this.navigate('redo')}
}
