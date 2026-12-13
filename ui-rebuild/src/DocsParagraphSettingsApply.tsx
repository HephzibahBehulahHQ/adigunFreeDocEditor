import {useCallback,useLayoutEffect,useState,useSyncExternalStore} from 'react';
import type {Editor} from '@tiptap/core';
import {DocsTextSettings} from './DocsTextSettings';
import {captureDocsParagraphSettings,readDocsParagraphSettings,assertDocsParagraphSnapshot,docsParagraphDraftPatch,applyDocsParagraphSettings,type DocsParagraphSettingsSeed,type DocsParagraphSnapshot} from './docs-paragraph-settings';
type State={snapshot?:DocsParagraphSnapshot;seed?:DocsParagraphSettingsSeed;changes:Record<string,string|boolean>;error?:string;token?:symbol;accessKey?:string};
export function createDocsParagraphSettingsSession(){
 let state:State={changes:{}};const listeners=new Set<()=>void>();const set=(next:State)=>{state=next;listeners.forEach(listener=>listener())};
 return {get:()=>state,subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}},
 open(editor:Editor|undefined,accessKey?:string){const token=Symbol();try{if(!editor)throw Error('Open an editable document first.');set({snapshot:captureDocsParagraphSettings(editor),seed:readDocsParagraphSettings(editor),changes:{},token,accessKey})}catch(error){set({changes:{},token,accessKey,error:error instanceof Error?error.message:'Select paragraphs first.'})}return token},
 close(token:symbol){if(state.token===token)set({changes:{}})},touch(){set({...state})},
 update(changes:Record<string,string|boolean>){set({...state,changes,error:state.snapshot?undefined:state.error})},
 fail(message:string){set({...state,error:message})},invalidate(){set({...state,snapshot:undefined,error:'Access changed. Reopen Paragraph settings.'})}
 };
}
export type DocsParagraphSettingsSession=ReturnType<typeof createDocsParagraphSettingsSession>;
export function DocsParagraphSettingsBody({editor,session,accessKey}:{editor:Editor|undefined;accessKey?:string;session:DocsParagraphSettingsSession}){
 const [openedEditor]=useState(editor),[seed]=useState(()=>{try{return editor?readDocsParagraphSettings(editor):undefined}catch{return undefined}});
 useLayoutEffect(()=>{const token=session.open(openedEditor,accessKey),refresh=()=>session.touch();openedEditor?.on('transaction',refresh);return()=>{openedEditor?.off('transaction',refresh);session.close(token)}},[openedEditor,session]);
 const update=useCallback((changes:Record<string,string|boolean>)=>session.update(changes),[session]);
 return <DocsTextSettings mode="paragraph" paragraphSeed={seed} onDraftChange={update}/>;
}
export function DocsParagraphSettingsFooter({editor,session,close,accessKey,blocked,allowed}:{editor:Editor|undefined;session:DocsParagraphSettingsSession;accessKey?:string;blocked?:boolean;allowed?:()=>boolean;close:(restoreFocus?:boolean)=>void}){
 const state=useSyncExternalStore(session.subscribe,session.get);useLayoutEffect(()=>{if(state.token&&(state.accessKey!==accessKey||allowed?.()===false)){session.invalidate();close(false)}},[accessKey,state.token,state.accessKey,session,close,allowed]);let error=state.error,ready=false;
 if(state.snapshot&&state.seed&&editor){try{assertDocsParagraphSnapshot(state.snapshot,editor);if(blocked||allowed?.()===false||state.accessKey!==accessKey)throw Error('Access changed or the document is busy. Reopen Paragraph settings.');if(Object.keys(state.changes).length){docsParagraphDraftPatch(state.seed,state.changes);ready=true}}catch(reason){error=reason instanceof Error?reason.message:'Reopen Paragraph settings.'}}
 return <>{error&&<span role="status" className="docs-font-apply-error">{error}</span>}<button type="button" disabled={!ready} onClick={()=>{try{if(!state.snapshot||!state.seed||!editor)return;if(blocked||allowed?.()===false||state.accessKey!==accessKey)throw Error('Access changed or the document is busy. Reopen Paragraph settings.');const patch=docsParagraphDraftPatch(state.seed,state.changes);if(!applyDocsParagraphSettings(state.snapshot,editor,patch)){session.fail('Those settings already match the paragraphs.');return}close(false);editor.view.focus()}catch(reason){session.fail(reason instanceof Error?reason.message:'Paragraph settings could not be applied.')}}}>Apply</button><button type="button" onClick={()=>close()}>Close</button></>;
}
