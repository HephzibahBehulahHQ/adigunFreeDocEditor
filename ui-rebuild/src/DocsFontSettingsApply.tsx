import {useCallback,useLayoutEffect,useState,useSyncExternalStore} from 'react';
import type {Editor} from '@tiptap/core';
import {DocsTextSettings,type DocsTextSettingsSeed} from './DocsTextSettings';
import {readDocsScripts,captureDocsFontSettings,assertDocsFontSnapshot,validateDocsFontPatch,applyDocsFontSettings,type DocsFontSnapshot,type DocsFontPatch} from './docs-font-settings';
type State={snapshot?:DocsFontSnapshot;patch:DocsFontPatch;blocked:boolean;error?:string;token?:symbol;accessKey?:string};
export function createDocsFontSettingsSession(){
 let state:State={patch:{},blocked:false};const listeners=new Set<()=>void>();const set=(next:State)=>{state=next;listeners.forEach(listener=>listener())};
 return {get:()=>state,subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}},
 open(editor:Editor|undefined,accessKey?:string){const token=Symbol();try{if(!editor)throw Error('Open an editable document first.');set({snapshot:captureDocsFontSettings(editor),patch:{},blocked:false,token,accessKey})}catch(error){set({patch:{},blocked:false,token,accessKey,error:error instanceof Error?error.message:'Select editable text first.'})}return token},
 close(token:symbol){if(state.token===token)set({patch:{},blocked:false})},touch(){set({...state})},
 update(changes:Record<string,string|boolean>){const map:Record<string,keyof DocsFontPatch>={latin:'fontFamily',size:'fontSize',fontColor:'color',fontStyle:'fontStyle'},patch:DocsFontPatch={};let blocked=false;for(const [key,value]of Object.entries(changes)){if(['strike','super','sub'].includes(key)&&typeof value==='boolean')patch[key==='super'?'superscript':key==='sub'?'subscript':'strike']=value;else if(map[key]&&typeof value==='string')(patch as Record<string,string>)[map[key]]=value;else blocked=true}set({...state,patch,blocked,error:state.snapshot?undefined:state.error})},
 fail(message:string){set({...state,error:message})},invalidate(){set({...state,snapshot:undefined,error:'Access changed. Reopen Font settings.'})}
 };
}
export type DocsFontSettingsSession=ReturnType<typeof createDocsFontSettingsSession>;
export function DocsFontSettingsBody({editor,seed,session,accessKey}:{editor:Editor|undefined;seed?:DocsTextSettingsSeed;accessKey?:string;session:DocsFontSettingsSession}){
 const [openedEditor]=useState(editor);
 useLayoutEffect(()=>{const token=session.open(openedEditor,accessKey),refresh=()=>session.touch();openedEditor?.on('transaction',refresh);return()=>{openedEditor?.off('transaction',refresh);session.close(token)}},[openedEditor,session]);
 const update=useCallback((changes:Record<string,string|boolean>)=>session.update(changes),[session]);
 const [initialSeed]=useState(()=>{if(!editor||!seed)return seed;const colors=new Set<string>(),strikes=new Set<boolean>();if(editor.state.selection.empty)strikes.add((editor.state.storedMarks??editor.state.selection.$from.marks()).some(mark=>mark.type.name==='strike'));if(!editor.state.selection.empty)editor.state.doc.nodesBetween(editor.state.selection.from,editor.state.selection.to,node=>{if(node.isText){strikes.add(node.marks.some(mark=>mark.type.name==='strike'));const raw=node.marks.find(mark=>mark.type.name==='textStyle')?.attrs.color??'';const span=document.createElement('span');span.style.color=raw;colors.add(span.style.color)}});return {...seed,...readDocsScripts(editor),strike:strikes.size>1?null:strikes.has(true),color:colors.size>1?null:seed.color}});
 return <DocsTextSettings mode="font" seed={initialSeed} onDraftChange={update}/>;
}
export function DocsFontSettingsFooter({editor,session,close,accessKey,blocked,allowed}:{editor:Editor|undefined;session:DocsFontSettingsSession;accessKey?:string;blocked?:boolean;allowed?:()=>boolean;close:(restoreFocus?:boolean)=>void}){
 const state=useSyncExternalStore(session.subscribe,session.get);useLayoutEffect(()=>{if(state.token&&(state.accessKey!==accessKey||allowed?.()===false)){session.invalidate();close(false)}},[accessKey,state.token,state.accessKey,session,close,allowed]);let error=state.error,ready=false;
 if(state.snapshot&&editor){try{assertDocsFontSnapshot(state.snapshot,editor);if(blocked||allowed?.()===false||state.accessKey!==accessKey)throw Error('Access changed or the document is busy. Reopen Font settings.');if(state.blocked)throw Error('Restore the other settings before applying font, style, size or color.');if(Object.keys(state.patch).length){validateDocsFontPatch(state.patch);ready=true}}catch(reason){error=reason instanceof Error?reason.message:'Reopen Font settings.'}}
 return <>{error&&<span role="status" className="docs-font-apply-error">{error}</span>}<button type="button" disabled={!ready} onClick={()=>{try{if(!state.snapshot||!editor)return;if(blocked||allowed?.()===false||state.accessKey!==accessKey)throw Error('Access changed or the document is busy. Reopen Font settings.');if(state.blocked)throw Error('Restore the other settings before applying font, style, size or color.');if(!applyDocsFontSettings(state.snapshot,editor,state.patch)){session.fail('Those settings already match the selection.');return}close(false);editor.view.focus()}catch(reason){session.fail(reason instanceof Error?reason.message:'Font settings could not be applied.')}}}>Apply</button><button type="button" onClick={()=>close()}>Close</button></>;
}
