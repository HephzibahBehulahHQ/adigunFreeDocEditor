export type SheetCells=Record<string,string>;
type Change={key:string;before:string|undefined;after:string|undefined};
type Entry={changes:Change[];group:number|null};
export const sheetHistoryLimits={entries:100,units:4*1024*1024} as const;
function snapshot(cells:SheetCells):SheetCells{return Object.freeze(Object.assign(Object.create(null),cells))}
const weight=(entry:Entry)=>entry.changes.reduce((size,change)=>size+change.key.length+(change.before?.length??0)+(change.after?.length??0),0);
export class SheetHistory{
 private current:SheetCells;private entries:Entry[]=[];private index=0;private activeCell:string|null=null;private group=0;
 private readonly maxEntries:number;private readonly maxUnits:number;
 constructor(cells:SheetCells,limits:{entries?:number;units?:number}={}){this.current=snapshot(cells);this.maxEntries=limits.entries??sheetHistoryLimits.entries;this.maxUnits=limits.units??sheetHistoryLimits.units;if(!Number.isInteger(this.maxEntries)||this.maxEntries<1||this.maxEntries>sheetHistoryLimits.entries||!Number.isInteger(this.maxUnits)||this.maxUnits<1||this.maxUnits>sheetHistoryLimits.units)throw Error('Invalid sheet history bounds.')}
 get cells(){return this.current}get canUndo(){return this.index>0}get canRedo(){return this.index<this.entries.length}
 beginCell(key:string){if(this.activeCell!==key){this.activeCell=key;this.group++}}
 commit(){this.activeCell=null}
 editCell(key:string,value:string){const next=Object.assign(Object.create(null),this.current);Object.defineProperty(next,key,{value,writable:true,enumerable:true,configurable:true});return this.apply(next,this.activeCell===key?this.group:null)}
 replaceCells(cells:SheetCells){this.commit();return this.apply(cells,null)}
 private apply(cells:SheetCells,group:number|null){
  const changes:Change[]=[];for(const key of new Set([...Object.keys(this.current),...Object.keys(cells)])){const before=Object.hasOwn(this.current,key)?this.current[key]:undefined,after=Object.hasOwn(cells,key)?cells[key]:undefined;if(after!==undefined&&typeof after!=='string')throw Error('Sheet cell contents must be text.');if(before!==after)changes.push({key,before,after})}
  if(!changes.length)return undefined;
  const kept=this.entries.slice(0,this.index),last=kept.at(-1),merge=group!==null&&last?.group===group;let entry:Entry={changes,group};
  if(merge){const combined=new Map(last.changes.map(change=>[change.key,{...change}]));for(const change of changes){const previous=combined.get(change.key);combined.set(change.key,previous?{...previous,after:change.after}:{...change})}entry={group,changes:[...combined.values()].filter(change=>change.before!==change.after)};kept.pop()}
  if(weight(entry)>this.maxUnits)throw Error('Edit exceeds the current sheet undo payload limit. Keep a native copy and reduce the edit size.');
  if(entry.changes.length)kept.push(entry);while(kept.length>this.maxEntries||kept.reduce((size,item)=>size+weight(item),0)>this.maxUnits)kept.shift();
  this.entries=kept;this.index=kept.length;this.current=snapshot(cells);return this.current;
 }
 private navigate(direction:'undo'|'redo'){
  this.commit();const entry=direction==='undo'?this.entries[this.index-1]:this.entries[this.index];if(!entry)return undefined;
  const next=Object.assign(Object.create(null),this.current);for(const change of entry.changes){const value=direction==='undo'?change.before:change.after;if(value===undefined)delete next[change.key];else Object.defineProperty(next,change.key,{value,writable:true,enumerable:true,configurable:true})}
  this.index+=direction==='undo'?-1:1;this.current=snapshot(next);return {cells:this.current,cell:entry.changes[0]?.key};
 }
 undo(){return this.navigate('undo')}redo(){return this.navigate('redo')}
}
