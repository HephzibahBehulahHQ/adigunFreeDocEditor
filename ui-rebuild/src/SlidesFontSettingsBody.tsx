import {useEffect,useRef,useState} from 'react';
import type {Editor} from '@tiptap/core';
import {applySlideFontPatch,captureSlideFontSettings,slideFontFamilies,validSlideFontPatch,type SlideFontPatch,type SlideFontSettingsBinding} from './slides-font-settings';
import {slideFontSettingGroups} from './slides-text-settings-catalog';
const connected:Record<string,keyof SlideFontPatch>={'latin-font':'family','font-style':'style','font-size':'size','font-color':'color'};
export function SlidesFontSettingsBody({editor,binding,busy=false,onApplied}:{editor:Editor|undefined;binding:SlideFontSettingsBinding|undefined;busy?:boolean;onApplied?:()=>void}){
 const [snapshot]=useState(()=>editor&&binding?captureSlideFontSettings(editor,binding):undefined),[patch,setPatch]=useState<SlideFontPatch>({}),[tab,setTab]=useState('Font'),[error,setError]=useState('');
 const latest=useRef({editor,binding,busy});latest.current={editor,binding,busy};
 const [,refresh]=useState(0);useEffect(()=>{if(!editor)return;const changed=()=>refresh(value=>value+1);editor.on('transaction',changed);editor.on('destroy',changed);return()=>{editor.off('transaction',changed);editor.off('destroy',changed)}},[editor]);
 const effectivePatch=Object.fromEntries(Object.entries(patch).filter(([key,value])=>{const initial=snapshot?.values[key as keyof SlideFontPatch];return initial==null||!(key==='color'?value.toUpperCase()===initial.toUpperCase():key==='size'?Number(value)===Number(initial):value===initial)})) as SlideFontPatch;
 const allowed=!!snapshot&&snapshot.valid(editor,binding,busy);
 function change(key:keyof SlideFontPatch,value:string){setPatch(previous=>({...previous,[key]:value}));setError('')}
 return <div className="slides-feature-options"><div className="slides-text-settings" data-slides-settings="font">
 <div className="slides-settings-tabs" role="tablist" aria-label="Font settings sections">{['Font','Character Spacing'].map(label=><button key={label} role="tab" aria-selected={tab===label} tabIndex={tab===label?0:-1} onKeyDown={event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?'Font':event.key==='End'?'Character Spacing':tab==='Font'?'Character Spacing':'Font';setTab(next);event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next==='Font'?0:1].focus()}}} onClick={()=>setTab(label)}>{label}</button>)}</div>
 <div role="tabpanel">{slideFontSettingGroups.filter(group=>tab==='Font'?group.id!=='character-spacing':group.id==='character-spacing').map(group=><fieldset key={group.id}><legend>{group.label}</legend>{group.fields.map(field=>{const key=connected[field.id],value=key?patch[key]??snapshot?.values[key]??'':'';const common={'aria-label':field.ariaLabel??field.label,disabled:!key||!allowed};let control;
 if(key==='family'||key==='style')control=<select {...common} value={value} onChange={event=>change(key,event.target.value)}><option value="">{snapshot?.values[key]===null?'Mixed':'Select'}</option>{key==='family'&&value&&!slideFontFamilies.includes(value as typeof slideFontFamilies[number])&&<option value={value} disabled>{value}</option>}{(key==='family'?slideFontFamilies:['Regular','Bold','Italic','Bold Italic']).map(choice=><option key={choice}>{choice}</option>)}</select>;
 else if(key)control=<input {...common} type={key==='size'?'number':'text'} min={key==='size'?1:undefined} max={key==='size'?400:undefined} step={key==='size'?'.01':undefined} placeholder={snapshot?.values[key]===null?'Mixed':undefined} value={value} onChange={event=>change(key,event.target.value)}/>;
 else if(field.kind==='select')control=<select {...common}>{field.options?.length?field.options.map(choice=><option key={choice}>{choice}</option>):<option value=""/>}</select>;
 else control=<input {...common} type={field.kind} defaultValue={field.kind==='color'?'#000000':undefined}/>;
 return <label key={field.id} className={field.kind==='checkbox'?'slides-setting-checkbox':undefined}><span>{field.label}</span>{control}</label>
 })}</fieldset>)}</div>
 {!allowed&&<p role="status">Select text and reopen Font settings to apply changes.</p>}{error&&<p role="alert">{error}</p>}
 <button disabled={!allowed||!validSlideFontPatch(effectivePatch)} onClick={()=>{const current=latest.current;if(!snapshot?.valid(current.editor,current.binding,current.busy)||!current.binding){setError('The selected text changed. Reopen Font settings.');return}if(current.binding.apply(snapshot.editor,()=>applySlideFontPatch(snapshot.editor,effectivePatch))){onApplied?.()}else setError('Font settings could not be applied. Reopen Font settings.')}}>Apply font settings</button>
 </div></div>
}
