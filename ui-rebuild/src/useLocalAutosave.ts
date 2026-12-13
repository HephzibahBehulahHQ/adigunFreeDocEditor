import {useEffect,useLayoutEffect,useRef} from 'react';
import type {FileDoc} from './model';

export interface LocalAutosaveOptions {
 enabled:boolean;
 files:FileDoc[];
 dirtyIds:ReadonlySet<string>;
 onSaved:(snapshot:FileDoc[])=>void;
 onFailure:(message:string)=>void;
 persist:(snapshot:FileDoc[])=>Promise<void>;
 current:()=>boolean;
 delayMs?:number;
}

/** Debounced browser-only persistence; callers retain responsibility for immutable state and dirty bookkeeping. */
export function useLocalAutosave({enabled,files,dirtyIds,onSaved,onFailure,persist,current:ownerCurrent,delayMs=1000}:LocalAutosaveOptions):void{
 const live=useRef({enabled,files,dirtyIds,mounted:true});
 const callbacks=useRef({onSaved,onFailure,persist,ownerCurrent});
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const delay=Number.isFinite(delayMs)?Math.max(0,delayMs):1000;
 // Synchronize committed inputs before an already-queued timeout can run, including before passive cleanup.
 useLayoutEffect(()=>{
  live.current={enabled,files,dirtyIds,mounted:true};
  callbacks.current={onSaved,onFailure,persist,ownerCurrent};
  if((!enabled||dirtyIds.size===0)&&timer.current!==undefined){clearTimeout(timer.current);timer.current=undefined;}
 });
 useLayoutEffect(()=>()=>{
  live.current.mounted=false;
  if(timer.current!==undefined){clearTimeout(timer.current);timer.current=undefined;}
 },[]);
 useEffect(()=>{
  if(!enabled||dirtyIds.size===0)return;
  const snapshot=files,capturedDirty=dirtyIds;
  const current=()=>live.current.mounted&&callbacks.current.ownerCurrent()&&live.current.enabled&&live.current.files===snapshot&&live.current.dirtyIds===capturedDirty&&live.current.dirtyIds.size>0;
  const handle=setTimeout(async()=>{
   if(timer.current===handle)timer.current=undefined;
   if(!current())return;
   try{
    if(!current())return;
    await callbacks.current.persist(snapshot);
   }catch{
    if(current())callbacks.current.onFailure('AutoSave could not save in this browser. Your changes remain open and unsaved. Use Save As to download a copy.');
    return;
   }
   if(current())callbacks.current.onSaved(snapshot);
  },delay);
  timer.current=handle;
  return()=>{clearTimeout(handle);if(timer.current===handle)timer.current=undefined;};
 },[enabled,files,dirtyIds,delay]);
}
