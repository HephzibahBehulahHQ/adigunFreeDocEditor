import type {Slide} from './model.ts';
type State={slides:Slide[];index:number};
type Entry={before:State;after:State;key:string|null;units:number};
const knownImmutable=new WeakSet<object>();
function freeze<T>(value:T):T{if(value&&typeof value==='object'){for(const nested of Object.values(value))freeze(nested);Object.freeze(value);knownImmutable.add(value)}return value}
function immutableCopy<T>(value:T):T{if(!value||typeof value!=='object')return value;if(knownImmutable.has(value))return value;if(Array.isArray(value))return freeze(value.map(immutableCopy)) as T;return freeze(Object.fromEntries(Object.entries(value).map(([key,item])=>[key,immutableCopy(item)]))) as T}
const copy=(slides:readonly Slide[])=>immutableCopy(slides) as Slide[];
function changedUnits(before:unknown,after:unknown):number{if(before===after)return 0;if(before&&after&&typeof before==='object'&&typeof after==='object'&&Array.isArray(before)===Array.isArray(after)){const left=before as Record<string,unknown>,right=after as Record<string,unknown>;let units=0;for(const key of new Set([...Object.keys(left),...Object.keys(right)]))units+=changedUnits(left[key],right[key]);return units}return (JSON.stringify(before)?.length??0)+(JSON.stringify(after)?.length??0)}
const state=(slides:readonly Slide[],index:number):State=>{if(!slides.length||!Number.isInteger(index))throw Error('Slide history requires an existing slide.');return {slides:copy(slides),index:Math.max(0,Math.min(slides.length-1,index))}};
export class SlideHistory{
 private revisionCount=0;private current:State;private entries:Entry[]=[];private cursor=0;private activeKey:string|null=null;private readonly limits:{entries:number;units:number};
 constructor(slides:readonly Slide[],index=0,limits={entries:100,units:4*1024*1024}){if(!Number.isInteger(limits.entries)||limits.entries<1||limits.entries>100||!Number.isInteger(limits.units)||limits.units<1||limits.units>4*1024*1024)throw Error('Invalid slide history bounds.');this.limits={...limits};this.current=state(slides,index)}
 get revision(){return this.revisionCount}get slides(){return this.current.slides}get canUndo(){return this.cursor>0}get canRedo(){return this.cursor<this.entries.length}
 commit(){this.activeKey=null}
 select(index:number){if(!Number.isInteger(index)||index<0||index>=this.current.slides.length)throw Error('Select an existing slide.');if(index!==this.current.index){this.revisionCount++;this.commit()}this.current={...this.current,index}}
 replace(slides:readonly Slide[],index=this.current.index,key?:string){
  const after=state(slides,index);if(JSON.stringify(after.slides)===JSON.stringify(this.current.slides))return undefined;
  const kept=this.entries.slice(0,this.cursor),last=kept.at(-1),merge=key!==undefined&&key===this.activeKey&&last?.key===key,before=merge?last.before:this.current;
  const units=changedUnits(before.slides,after.slides);
  if(units>this.limits.units)throw Error('Slide edit exceeds the undo payload limit. Keep a native copy and reduce the document size.');
  if(merge)kept.pop();const changed=JSON.stringify(before.slides)!==JSON.stringify(after.slides);if(changed)kept.push({before,after,key:key??null,units});while(kept.length>this.limits.entries||kept.reduce((n,e)=>n+e.units,0)>this.limits.units)kept.shift();
  this.revisionCount++;this.entries=kept;this.cursor=kept.length;this.current=after;this.activeKey=changed?(key??null):null;return after;
 }
 private move(direction:'undo'|'redo'){
  this.commit();const entry=this.entries[direction==='undo'?this.cursor-1:this.cursor];if(!entry)return undefined;
  this.revisionCount++;this.cursor+=direction==='undo'?-1:1;this.current=direction==='undo'?entry.before:entry.after;
  return {...this.current,field:entry.key?.split(':').at(-1)??'title',target:entry.key?.split(':')[1]==='shape'?'shape':['scene','object'].includes(entry.key?.split(':')[1]??'')?'scene':'text'};
 }
 undo(){return this.move('undo')}redo(){return this.move('redo')}
}
