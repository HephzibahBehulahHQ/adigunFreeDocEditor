import {useState} from 'react';
import {slideFontSettingGroups,slideParagraphSettingGroups,type SlideTextSettingField} from './slides-text-settings-catalog';
/** Draft-only settings body shared by ribbon launchers and future context entry wiring. */
export function SlidesTextSettingsBody({kind}:{kind:'font'|'paragraph'}){
 const[fontTab,setFontTab]=useState('font'),[draft,setDraft]=useState<Record<string,string|boolean>>({});
 const groups=kind==='font'?slideFontSettingGroups.filter(group=>fontTab==='character-spacing'?group.id==='character-spacing':group.id!=='character-spacing'):slideParagraphSettingGroups;
 function field(control:SlideTextSettingField){
  const id='slides-'+kind+'-'+control.id,common={id,'aria-label':control.ariaLabel??control.label,disabled:control.disabled};
  const value=String(draft[control.id]??(control.kind==='select'?control.options?.[0]??'':control.kind==='color'?'#000000':'')),change=(value:string|boolean)=>setDraft(previous=>({...previous,[control.id]:value}));
  const input=control.kind==='select'?<select {...common} value={value} onChange={event=>change(event.target.value)}>{control.options?.length?control.options.map(option=><option key={option}>{option}</option>):<option value=""/>}</select>:control.kind==='checkbox'?<input {...common} type="checkbox" checked={!!draft[control.id]} onChange={event=>change(event.target.checked)}/>:<input {...common} type={control.kind} value={value} onChange={event=>change(event.target.value)} step={control.kind==='number'?'any':undefined}/>;
  return <label key={control.id} className={control.kind==='checkbox'?'slides-setting-checkbox':undefined} htmlFor={id}><span>{control.label}</span>{input}</label>;
 }
 const tabs=kind==='font'?[['font','Font'],['character-spacing','Character Spacing']]:[['paragraph','Indents and Spacing']],selected=kind==='font'?fontTab:'paragraph';
 return <div className="slides-text-settings" data-slides-settings={kind} onKeyDown={event=>{const target=event.target as HTMLElement;if((event.ctrlKey||event.metaKey)&&['z','y','x','c','v'].includes(event.key.toLowerCase())&&!target.closest('input,textarea,[contenteditable="true"]')){event.preventDefault();event.stopPropagation()}}}>
  <div className="slides-settings-tabs" role="tablist" aria-label={kind==='font'?'Font settings sections':'Paragraph settings sections'}>{tabs.map(([id,label],index)=><button key={id} id={'slides-settings-tab-'+id} role="tab" type="button" aria-selected={selected===id} aria-controls={'slides-settings-panel-'+id} tabIndex={selected===id?0:-1} onClick={()=>setFontTab(id)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;setFontTab(tabs[next][0]);document.getElementById('slides-settings-tab-'+tabs[next][0])?.focus()}}>{label}</button>)}</div>
  <div role="tabpanel" id={'slides-settings-panel-'+selected} aria-labelledby={'slides-settings-tab-'+selected} tabIndex={0}>{groups.map(group=><fieldset key={group.id}><legend>{group.label}</legend>{group.fields.map(field)}</fieldset>)}</div>
  <button disabled>{kind==='font'?'Apply font settings':'Apply spacing'}</button>
 </div>;
}
