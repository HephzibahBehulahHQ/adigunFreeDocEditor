import {decodePdfSource,isPdfSource,type PdfSource} from './pdf-source.ts';

export type PdfHistoryState=Readonly<{source:Readonly<PdfSource>;page:number}>;
export const pdfHistoryLimits={entries:30,bytes:64*1024*1024} as const;
export type PdfHistoryBounds={entries?:number;bytes?:number};
// A conservative payload budget, not an exact engine heap measurement. Strings may be UTF-16.
const stateOverhead=192;
function snapshot(source:PdfSource,page:number):PdfHistoryState{
 if(!isPdfSource(source))throw Error('Invalid PDF history source.');
 if(!Number.isInteger(page)||page<1||page>source.pageCount)throw Error('Select an existing PDF page.');
 // This enforces the real header and decoded byte limit, not just base64 metadata.
 // Structural PDF parsing/page-count agreement belongs to the validated source attachment path.
 decodePdfSource(source);
 const copy=Object.freeze({format:source.format,sourceName:source.sourceName,pageCount:source.pageCount,data:source.data});
 return Object.freeze({source:copy,page});
}
function equalSource(a:Readonly<PdfSource>,b:Readonly<PdfSource>){return a.format===b.format&&a.sourceName===b.sourceName&&a.pageCount===b.pageCount&&a.data===b.data}
function weight(states:readonly PdfHistoryState[]){
 const payloads=new Set<string>();let bytes=0;
 for(const state of states){bytes+=stateOverhead+state.source.sourceName.length*2;if(!payloads.has(state.source.data)){payloads.add(state.source.data);bytes+=state.source.data.length*2}}
 return bytes;
}
/** Session-only, per-document immutable binary snapshots. No serialization or PDF validity certification. */
export class PdfHistory{
 private states:PdfHistoryState[]=[];private cursor=0;
 private readonly limits:{entries:number;bytes:number};
 constructor(source:PdfSource,page=1,limits:PdfHistoryBounds={}){
  const entries=limits.entries??pdfHistoryLimits.entries,bytes=limits.bytes??pdfHistoryLimits.bytes;
  if(!Number.isInteger(entries)||entries<1||entries>pdfHistoryLimits.entries||!Number.isInteger(bytes)||bytes<1||bytes>pdfHistoryLimits.bytes)throw Error('Invalid PDF history bounds.');
  this.limits={entries,bytes};this.reset(source,page);
 }
 get state():PdfHistoryState|undefined{return this.states[this.cursor]}
 get source(){return this.state?.source}get page(){return this.state?.page}
 get canUndo(){return this.states.length>0&&this.cursor>0}
 get canRedo(){return this.states.length>0&&this.cursor<this.states.length-1}
 get retainedBytes(){return weight(this.states)}
 get undoCount(){return this.states.length?this.cursor:0}get redoCount(){return this.states.length?this.states.length-this.cursor-1:0}
 private requireCurrent(){const current=this.state;if(!current)throw Error('PDF history has been disposed. Reset it before editing.');return current}
 select(page:number){
  const current=this.requireCurrent();if(!Number.isInteger(page)||page<1||page>current.source.pageCount)throw Error('Select an existing PDF page.');
  if(current.page!==page)this.states[this.cursor]=Object.freeze({source:current.source,page});
  return this.state!;
 }
 record(source:PdfSource,page=1):PdfHistoryState|undefined{
  const current=this.requireCurrent(),after=snapshot(source,page);
  if(equalSource(current.source,after.source)){this.select(page);return undefined}
  // Refuse the transaction rather than committing a change with no possible undo.
  if(weight([current,after])>this.limits.bytes)throw Error('PDF edit exceeds the binary undo payload budget. Keep a saved copy or use a smaller PDF.');
  const next=[...this.states.slice(0,this.cursor+1),after];
  while(next.length>this.limits.entries+1||weight(next)>this.limits.bytes)next.shift();
  this.states=next;this.cursor=next.length-1;return this.state;
 }
 undo():PdfHistoryState|undefined{if(!this.canUndo)return undefined;this.cursor--;return this.state}
 redo():PdfHistoryState|undefined{if(!this.canRedo)return undefined;this.cursor++;return this.state}
 /** Attach/open replacement: validate first, then release all preceding undo and redo snapshots. */
 reset(source:PdfSource,page=1){
  const next=snapshot(source,page);if(weight([next])>this.limits.bytes)throw Error('PDF source exceeds the binary history payload budget.');
  this.states=[next];this.cursor=0;return next;
 }
 /** Closing a document must release history, rather than retaining source strings in a shared map. */
 dispose(){this.states=[];this.cursor=0}
}
