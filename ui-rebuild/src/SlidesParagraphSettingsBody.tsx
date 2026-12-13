import {useEffect,useRef,useState} from 'react';
import type {Editor} from '@tiptap/core';
import type {SlideFontSettingsBinding} from './slides-font-settings';
import {applySlideParagraphAlignment,captureSlideParagraphSettings} from './slides-paragraph-settings';
import {slideParagraphSettingGroups} from './slides-text-settings-catalog';
const choices:Record<string,string>={Left:'left',Center:'center',Right:'right',Justified:'justify'};
export function SlidesParagraphSettingsBody({editor,binding,busy=false,onApplied}:{editor:Editor|undefined;binding:SlideFontSettingsBinding|undefined;busy?:boolean;onApplied?:()=>void}){
 const [snapshot]=useState(()=>editor&&binding?captureSlideParagraphSettings(editor,binding):undefined),[alignment,setAlignment]=useState<string|undefined>(),[error,setError]=useState('');
 const latest=useRef({editor,binding,busy});latest.current={editor,binding,busy};const [,refresh]=useState(0);
 useEffect(()=>{if(!editor)return;const changed=()=>refresh(value=>value+1);editor.on('transaction',changed);editor.on('destroy',changed);return()=>{editor.off('transaction',changed);editor.off('destroy',changed)}},[editor]);
 const allowed=!!snapshot&&snapshot.valid(editor,binding,busy),value=alignment??snapshot?.alignment??'',changed=alignment!==undefined&&alignment!==snapshot?.alignment;
 return <div className="slides-feature-options"><div className="slides-text-settings" data-slides-settings="paragraph">
  <div className="slides-settings-tabs" role="tablist" aria-label="Paragraph settings sections"><button role="tab" aria-selected="true">Indents and Spacing</button></div>
  <div role="tabpanel">{slideParagraphSettingGroups.map(group=><fieldset key={group.id}><legend>{group.label}</legend>{group.fields.map(field=><label key={field.id}><span>{field.label}</span>{field.id==='alignment'?<select aria-label="Alignment" disabled={!allowed} value={value} onChange={event=>{setAlignment(event.target.value);setError('')}}><option value="">{snapshot?.alignment===null?'Mixed':'Select'}</option>{field.options!.map(label=><option key={label} value={choices[label]??label} disabled={!choices[label]}>{label}</option>)}</select>:field.kind==='select'?<select aria-label={field.ariaLabel??field.label} disabled>{field.options?.map(choice=><option key={choice}>{choice}</option>)}</select>:<input aria-label={field.ariaLabel??field.label} type={field.kind} disabled/>}</label>)}</fieldset>)}</div>
  <p>Alignment applies to the paragraphs containing the selected text.</p>{!allowed&&<p role="status">Select text and reopen Paragraph settings to apply changes.</p>}{error&&<p role="alert">{error}</p>}
  <button disabled={!allowed||!changed||!Object.values(choices).includes(value)} onClick={()=>{const current=latest.current;if(!snapshot?.valid(current.editor,current.binding,current.busy)||!current.binding){setError('The selected text changed. Reopen Paragraph settings.');return}if(current.binding.apply(snapshot.editor,()=>applySlideParagraphAlignment(snapshot.editor,value)))onApplied?.();else setError('Paragraph settings could not be applied. Reopen Paragraph settings.')}}>Apply paragraph settings</button>
 </div></div>
}
