import {useEffect,useId,useState,type InputHTMLAttributes} from 'react';
import './docs-text-settings.css';
import type {DocsParagraphSettingsSeed} from './docs-paragraph-settings';
export type DocsTextSettingsSeed={fontFamily:string|null;fontSizePt:number|null;color:string|null};
type Draft=Record<string,string|boolean>;
const lineModes=['Single','1.5 lines','Double','At least','Exactly','Multiple'];
function initial(seed?:DocsTextSettingsSeed):Draft{return {latin:seed?.fontFamily??'',asian:'',complex:'',fontStyle:'',complexStyle:'',size:seed?.fontSizePt==null?'':String(seed.fontSizePt),complexSize:'',fontColor:seed?.color??'',underlineStyle:'(None)',underlineColor:'#000000',emphasis:'(None)',scale:'100',spacing:'Normal',spacingBy:'',position:'Normal',positionBy:'',kern:false,kernSize:'',fontGrid:true,alignment:'Left',outline:'Body text',direction:'Left-to-right',left:'0',right:'0',special:'(None)',indentBy:'',rightGrid:true,before:'0',after:'0',lineMode:'Single',lineAt:'1',paragraphGrid:true,widow:true,keepNext:false,keepLines:false,pageBefore:false,asianRules:true,latinWrap:false,hangingPunctuation:true,compress:false,asianLatin:true,asianNumbers:true,textAlignment:'Auto'}}
/** Local drafts: the connected Font/Paragraph footers validate and apply their supported subsets. */
export function DocsTextSettings({mode,seed,paragraphSeed,onDraftChange}:{mode:'font'|'paragraph';seed?:DocsTextSettingsSeed;paragraphSeed?:DocsParagraphSettingsSeed;onDraftChange?:(changes:Record<string,string|boolean>)=>void}){
 const[baseline]=useState<Draft>(()=>({...initial(seed),...(mode==='paragraph'&&paragraphSeed?{alignment:paragraphSeed.alignment,lineMode:paragraphSeed.lineMode,lineAt:paragraphSeed.lineAt}:{})})),[draft,setDraft]=useState<Draft>(()=>({...baseline})),[tab,setTab]=useState(0),uid=useId();
 useEffect(()=>{onDraftChange?.(Object.fromEntries(Object.entries(draft).filter(([key,value])=>value!==baseline[key]&&!(baseline[key]===undefined&&value===false))))},[draft,baseline,onDraftChange]);
 const tabs=mode==='font'?['Font','Character Spacing']:['Indents and Spacing','Line and Page Breaks'];
 const update=(key:string,value:string|boolean)=>setDraft(old=>({...old,[key]:value}));
 function field(label:string,key:string,props:InputHTMLAttributes<HTMLInputElement>={},unit?:string){return <label className="docs-text-field">{label}<span><input aria-label={props['aria-label']??label} {...props} placeholder={['latin','size','fontColor'].includes(key)&&baseline[key]===''?'Mixed':props.placeholder} value={props.type==='color'&&!draft[key]?'#000000':String(draft[key]??'')} onChange={event=>update(key,event.target.value)}/>{unit&&<small>{unit}</small>}</span></label>}
 function select(label:string,key:string,options:readonly string[]){return <label className="docs-text-field">{label}<select aria-label={label} value={String(draft[key])} onChange={event=>update(key,event.target.value)}>{baseline[key]===''&&['alignment','lineMode'].includes(key)&&<option value="">{key==='alignment'?paragraphSeed?.alignmentHint??'Choose alignment':paragraphSeed?.lineHint??'Choose line spacing'}</option>}{options.map(option=><option key={option}>{option}</option>)}</select></label>}
 function check(label:string,key:string){return <label className="docs-text-check"><input type="checkbox" checked={!!draft[key]} onChange={event=>update(key,event.target.checked)}/>{label}</label>}
 const fontEffects=[['Strikethrough','strike'],['Small caps','smallCaps'],['Double strikethrough','doubleStrike'],['All caps','allCaps'],['Superscript','super'],['Hidden','hidden'],['Subscript','sub']];
 const cancel=()=>document.getElementById(uid)?.closest('[role=dialog]')?.querySelector<HTMLButtonElement>('[aria-label="Close feature panel"]')?.click();
 return <div id={uid} className="docs-text-settings" data-docs-settings={mode}>
  <div role="tablist" aria-label={mode==='font'?'Font settings pages':'Paragraph settings pages'}>{tabs.map((name,index)=><button type="button" role="tab" key={name} id={uid+'-tab-'+index} aria-controls={uid+'-panel'} aria-selected={tab===index} tabIndex={tab===index?0:-1} onClick={()=>setTab(index)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();event.stopPropagation();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(tab+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;setTab(next);event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus({preventScroll:true})}}>{name}</button>)}</div>
  <section id={uid+'-panel'} role="tabpanel" aria-labelledby={uid+'-tab-'+tab}>
  {mode==='font'&&tab===0&&<>
   <div className="docs-font-script-grid">{field('Latin text font','latin')}{field('Font style','fontStyle')}{field('Size','size',{type:'number',min:1,step:.5})}{field('Asian text font','asian')}<span/><span/><h3>Complex scripts font</h3>{field('Font','complex',{'aria-label':'Complex scripts font'})}{field('Font style','complexStyle',{'aria-label':'Complex scripts font style'})}{field('Size','complexSize',{type:'number',min:1,step:.5,'aria-label':'Complex scripts font size'})}</div>
   <fieldset><legend>All text</legend><div className="docs-font-all-text">{field('Font color','fontColor',{type:'color'})}{baseline.fontColor===''&&<span>Mixed font colors</span>}{field('Underline style','underlineStyle')}{field('Underline color','underlineColor',{type:'color'})}{field('Emphasis mark','emphasis')}</div></fieldset>
   <fieldset><legend>Effects</legend><div className="docs-settings-two-columns">{fontEffects.map(([label,key])=><div key={key}>{check(label,key)}</div>)}</div></fieldset>
  </>}
  {mode==='font'&&tab===1&&<div className="docs-settings-character">
   {field('Scale','scale',{type:'number',min:50,max:200},'%')}
   <div className="docs-settings-pair">{select('Spacing','spacing',['Normal','Expanded','Condensed'])}{field('By','spacingBy',{type:'number',step:.01,disabled:draft.spacing==='Normal','aria-label':'Spacing By'},'cm')}</div>
   <div className="docs-settings-pair">{select('Position','position',['Normal','Raised','Lowered'])}{field('By','positionBy',{type:'number',step:.01,disabled:draft.position==='Normal','aria-label':'Position By'},'cm')}</div>
   <div className="docs-settings-pair">{check('Kerning for fonts','kern')}{field('Points and above','kernSize',{type:'number',min:1,disabled:!draft.kern})}</div>
   {check('Snap to grid when document grid is defined','fontGrid')}
  </div>}
  {mode==='paragraph'&&tab===0&&<>
   <fieldset><legend>General</legend><div className="docs-settings-two-columns">{select('Alignment','alignment',['Left','Centered','Right','Justified','Distributed'])}{field('Outline Level','outline')}</div><div className="docs-direction"><span>Direction</span>{['Right-to-left','Left-to-right'].map(value=><label key={value}><input type="radio" name={uid+'-direction'} value={value} checked={draft.direction===value} onChange={()=>update('direction',value)}/>{value}</label>)}</div></fieldset>
   <fieldset><legend>Indentation</legend><div className="docs-settings-two-columns">{field('Left','left',{type:'number',step:.01},'cm')}{field('Special','special')}{field('Right','right',{type:'number',step:.01},'cm')}{field('By','indentBy',{type:'number',step:.1,'aria-label':'Indentation By'},'ch')}</div>{check('Automatically adjust right indent when document grid is defined','rightGrid')}</fieldset>
   <fieldset><legend>Spacing</legend><div className="docs-settings-two-columns">{field('Before','before',{type:'number',min:0,step:.1},'line')}{select('Line Spacing','lineMode',lineModes)}{field('After','after',{type:'number',min:0,step:.1},'line')}{field('At','lineAt',{type:'number',min:0,step:.05,disabled:['Single','1.5 lines','Double'].includes(String(draft.lineMode))})}</div>{check('Snap to grid when document grid is defined','paragraphGrid')}</fieldset>
  </>}
  {mode==='paragraph'&&tab===1&&<>
   <fieldset><legend>Pagination</legend><div className="docs-settings-two-columns">{check('Widow/Orphan control','widow')}{check('Keep with next','keepNext')}{check('Keep lines together','keepLines')}{check('Page break before','pageBefore')}</div></fieldset>
   <fieldset><legend>Line Break</legend>{check('Use Asian rules for controlling first and last characters','asianRules')}{check('Allow Latin text to wrap in the middle of a word','latinWrap')}{check('Allow hanging punctuation','hangingPunctuation')}</fieldset>
   <fieldset><legend>Character Spacing</legend><div className="docs-settings-two-columns"><div>{check('Allow punctuation at the start of a line to compress','compress')}{check('Automatically adjust space between Asian and Latin text','asianLatin')}{check('Automatically adjust space between Asian text and numbers','asianNumbers')}</div>{select('Text alignment','textAlignment',['Auto','Top','Center','Baseline','Bottom'])}</div></fieldset>
  </>}
  <fieldset className="docs-settings-preview"><legend>Preview</legend><p style={mode==='font'?{fontFamily:String(draft.latin)||undefined,fontSize:Math.max(8,Math.min(28,Number(draft.size)||14)),color:String(draft.fontColor),textDecoration:draft.strike||draft.doubleStrike?'line-through':undefined}:undefined}>AdigunFreeDocEditor</p></fieldset>
  </section>
  <div className="docs-settings-actions">{mode==='font'?<><button type="button" disabled>Set As Default</button><button type="button" disabled>Text Effects...</button></>:<button type="button" disabled>Tabs...</button>}<button type="button" onClick={cancel}>Cancel</button></div>
 </div>;
}
