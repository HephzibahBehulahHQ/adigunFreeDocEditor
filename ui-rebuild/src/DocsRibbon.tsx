import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Editor} from '@tiptap/core';
import type {ReactNode} from 'react';
import type {DocsViewState} from './docs-view';
import {OfficeRibbon,type OfficeRibbonItem} from './OfficeRibbon';
import {marginPresets,paperSizes,isDocsPageLayout,type DocsPageLayout} from './docs-page-layout';
import {docsRibbonCatalog,docsRibbonCommand,type DocsRibbonTab} from './docs-ribbon-catalog';
import {docFontFamilies,docPointSizes,readDocsFormat} from './docs-format';
import {DocsCaseControl} from './DocsCaseControl';
import {DocsSpacingControl} from './DocsSpacingControl';
import {DocsShadingControl} from './DocsShadingControl';
import {DocsBordersControl} from './DocsBordersControl';
import {DocsSelectControl} from './DocsSelectControl';
import {DocsStyleGallery} from './DocsStyleGallery';
import {DocsPasteControl} from './DocsPasteControl';
import {DocsFormatPainter} from './DocsFormatPainter';
import {writeDocsClipboard,readDocsClipboard} from './docs-clipboard';
import {docsCaseModes,changeDocsCase} from './docs-case';
import {docsSelectionActions,selectDocsContent} from './docs-selection';
import {setDocsSpacing,setDocsSpacingBatch} from './docs-spacing';

export interface DocsRibbonProps {
 editor:Editor|undefined;tab:string;view?:DocsViewState;onViewCommand?:(id:string)=>void;layout?:DocsPageLayout;onLayoutChange?:(layout:DocsPageLayout)=>void;
 onAction:(command:string,value?:string)=>void;
 onCommand:(label:string)=>void;
 onMessage:(message:string)=>void;
}
const actions:Record<string,string>={
 'Bold':'bold','Italic':'italic','Underline':'underline','Strikethrough':'strikeThrough',
 'Subscript':'subscript','Superscript':'superscript','Clear Formatting':'clearFormatting',
 'Grow Font':'growFont','Shrink Font':'shrinkFont','Align Left':'justifyLeft','Center':'justifyCenter',
 'Align Right':'justifyRight','Justify':'justifyFull','Bullets':'insertUnorderedList','Numbering':'insertOrderedList',
 'Decrease Indent':'outdent','Increase Indent':'indent',
};
const dialogs:Record<string,string>={'Table':'Table','Pictures':'Picture','Link':'Link','Symbol':'Symbol','Word Count':'Word Count','Find and Replace':'Find & Replace'};
const controls=new Set(['font-family','font-size','change-case','paragraph-spacing','styles','highlight-color','font-color','shading','borders','select','paste']);
const supportedViewIds=new Set(['docs.view.ruler','docs.view.navigation-pane','docs.view.gridlines','docs.view.eye-protection-mode','docs.view.zoom','docs.view.100','docs.view.page-width']);
const styleNames=new Set(['Normal','No Spacing','Heading 1','Heading 2','Heading 3','Title','Subtitle']);
/** Full reference catalog with genuine engines enabled; unsupported services remain explicitly unavailable. */
export function DocsRibbon({editor,tab,onAction,onCommand,onMessage,layout,onLayoutChange,view,onViewCommand}:DocsRibbonProps){
 const activeTab=Object.hasOwn(docsRibbonCatalog,tab)?tab as DocsRibbonTab:'Home';
 const selection=editor?readDocsFormat(editor):{fontFamily:'Calibri',fontSizePt:11,color:'#000000',highlight:'#fff09b'};
 function canRun(item:OfficeRibbonItem){
  if(view&&onViewCommand&&supportedViewIds.has(item.id))return true;
  return !!editor&&((!!layout&&!!onLayoutChange&&['margins','orientation','paper-size','margin-top','margin-bottom','margin-left','margin-right'].includes(item.control??''))||nestedAction(item)!==undefined||controls.has(item.control??'')||!!actions[item.label]||!!dialogs[item.label]||styleNames.has(item.label)||['Format Painter','Cut','Copy','Blank Page'].includes(item.label));
 }
 function nestedAction(item:OfficeRibbonItem):(()=>void)|undefined {
  const id=item.id;
  if(layout&&onLayoutChange){
   if(id.startsWith('docs.page-layout.margins.')&&Object.hasOwn(marginPresets,item.label))return ()=>onLayoutChange({...layout,margins:{...marginPresets[item.label as keyof typeof marginPresets]}});
   if(id.startsWith('docs.page-layout.orientation.')&&['Portrait','Landscape'].includes(item.label))return ()=>onLayoutChange({...layout,orientation:item.label as DocsPageLayout['orientation']});
   if(id.startsWith('docs.page-layout.size.')&&Object.hasOwn(paperSizes,item.label))return ()=>onLayoutChange({...layout,size:item.label as DocsPageLayout['size']});
  }
  if(id.startsWith('docs.home.font-family.'))return ()=>onAction('fontName',item.label);
  if(id.startsWith('docs.home.font-size.'))return ()=>onAction('fontSize',item.label+'pt');
  if(id.startsWith('docs.home.change-case.')){const mode=docsCaseModes.find(([,label])=>label===item.label)?.[0];if(mode)return ()=>{if(editor)changeDocsCase(editor,mode)}}
  if(id.startsWith('docs.home.select.')){const action=docsSelectionActions.find(([,label])=>label===item.label)?.[0];if(action)return ()=>{if(editor)selectDocsContent(editor,action)}}
  if(id.startsWith('docs.home.paste.')){const mode=item.label==='Keep Source'?'source':item.label==='Merge Formatting'?'merge':'text';return ()=>{if(editor)void readDocsClipboard(editor,mode).catch(error=>onMessage(error instanceof Error?error.message:'Paste failed.'))}}
  if(id.startsWith('docs.home.line-paragraph-spacing.')&&['1','1.15','1.5','2','2.5','3'].includes(item.label))return ()=>{if(editor)setDocsSpacing(editor,'lineHeight',item.label)};
  if(id.startsWith('docs.home.line-paragraph-spacing.')&&item.label==='Use style defaults')return ()=>{if(editor)setDocsSpacingBatch(editor,{lineHeight:null,spacingBefore:null,spacingAfter:null})};
  if(id.startsWith('docs.insert.table.'))return ()=>onCommand('Table');
  if(id==='docs.home.find-and-replace.find'||id==='docs.home.find-and-replace.replace')return ()=>onCommand('Find & Replace');
  return undefined;
 }
 function adapt(item:OfficeRibbonItem):OfficeRibbonItem{
  const children=item.children?.map(adapt);
  const direct=canRun(item);
  const available=direct||!!children?.length;
  const marks:Record<string,string>={Bold:'bold',Italic:'italic',Underline:'underline',Strikethrough:'strike',Subscript:'subscript',Superscript:'superscript'};
  const align:Record<string,string>={'Align Left':'left',Center:'center','Align Right':'right',Justify:'justify'};
  const viewChecked:Record<string,boolean|undefined>={'docs.view.ruler':view?.ruler,'docs.view.navigation-pane':view?.navigation,'docs.view.gridlines':view?.gridlines,'docs.view.eye-protection-mode':view?.eyeProtection,'docs.view.page-width':view?.fitWidth,'docs.view.100':view?view.zoom===100&&!view.fitWidth:undefined};
  const checked=view&&Object.hasOwn(viewChecked,item.id)?viewChecked[item.id]:marks[item.label]?editor?.isActive(marks[item.label])??false:align[item.label]?editor?.isActive({textAlign:align[item.label]})??false:item.checked;
  return {...item,children,checked,kind:view&&onViewCommand&&supportedViewIds.has(item.id)?(item.kind==='check'?'check':'button'):children?.length&&!direct?'button':item.kind,disabled:!available,disabledReason:available?undefined:!editor?'Open an editable document first.':item.label.includes('unverified tooltip')?'The source icon tooltip has not been verified.':'This command requires an editing engine or configured service that is not available yet.'};
 }
 function dispatch(id:string){
  const item=docsRibbonCommand(id);if(!item)return;
  if(view&&onViewCommand&&supportedViewIds.has(id)){onViewCommand(id);return;}
  if(!editor)return;
  const nested=nestedAction(item);if(nested){nested();return;}
  if(actions[item.label]){onAction(actions[item.label]);return;}
  if(styleNames.has(item.label)){onAction('docStyle',item.label);return;}
  if(item.label==='Blank Page'){onAction('pageBreak');return;}
  if(item.label==='Cut'||item.label==='Copy'){
   void writeDocsClipboard(editor,item.label==='Cut').catch(error=>onMessage(error instanceof Error?error.message:'Clipboard access failed.'));return;
  }
  if(dialogs[item.label])onCommand(dialogs[item.label]);
 }
 function control(item:OfficeRibbonItem):ReactNode|undefined{
  if(item.label==='Format Painter')return <DocsFormatPainter editor={editor} onMessage={onMessage}/>;
  if(layout&&onLayoutChange&&['margins','orientation','paper-size'].includes(item.control??''))return <DocsLayoutSlot label={item.label as 'Margins'|'Orientation'|'Size'} layout={layout} onChange={onLayoutChange}/>;
  if(layout&&onLayoutChange&&item.control?.startsWith('margin-')){const side=item.control.slice(7) as keyof DocsPageLayout['margins'];return <label>{side[0].toUpperCase()+side.slice(1)}<input aria-label={side[0].toUpperCase()+side.slice(1)+' margin (inches)'} type="number" min="0" max={100/25.4} step="0.01" value={Number((layout.margins[side]/25.4).toFixed(4))} onChange={event=>{const value=event.currentTarget.valueAsNumber;if(!Number.isFinite(value))return;const next={...layout,margins:{...layout.margins,[side]:value*25.4}};if(isDocsPageLayout(next))onLayoutChange(next);else onMessage('Margins must leave at least 20 mm of usable page content.')}}/>in</label>;}
  switch(item.control){
   case 'paste':return <DocsPasteControl editor={editor} onMessage={onMessage}/>;
   case 'font-family':{
    const family=selection.fontFamily??'';
    return <select aria-label="Font family" disabled={!editor} value={family} onChange={event=>onAction('fontName',event.target.value)}>{!family&&<option value="" aria-label="Mixed font families"/>}{family&&!docFontFamilies.includes(family)&&<option value={family}>{family}</option>}{docFontFamilies.map(font=><option key={font}>{font}</option>)}</select>;
   }
   case 'font-size':{
    const size=selection.fontSizePt===null?'':selection.fontSizePt+'pt';
    return <select aria-label="Font size" disabled={!editor} value={size} onChange={event=>onAction('fontSize',event.target.value)}>{!size&&<option value="" aria-label="Mixed font sizes"/>}{selection.fontSizePt!==null&&!docPointSizes.includes(selection.fontSizePt)&&<option value={size}>{selection.fontSizePt}</option>}{docPointSizes.map(points=><option key={points} value={points+'pt'}>{points}</option>)}</select>;
   }
   case 'change-case':return <DocsCaseControl editor={editor}/>;
   case 'paragraph-spacing':return <DocsSpacingControl editor={editor}/>;
   case 'shading':return <DocsShadingControl editor={editor}/>;
   case 'borders':return <DocsBordersControl editor={editor}/>;
   case 'select':return <DocsSelectControl editor={editor}/>;
   case 'styles':return <DocsStyleGallery editor={editor} onApply={name=>onAction('docStyle',name)}/>;
   case 'font-color':return <label title="Text color" className="color-input"><b>A</b><input aria-label="Text color" type="color" disabled={!editor} value={selection.color} onChange={event=>onAction('foreColor',event.target.value)}/></label>;
   case 'highlight-color':return <label title="Text highlight" className="color-input"><span>Highlight</span><input aria-label="Text highlight color" type="color" disabled={!editor} value={selection.highlight} onChange={event=>onAction('hiliteColor',event.target.value)}/></label>;
   default:return undefined;
  }
 }
 return <div className="docs-font-controls" data-docs-ribbon="reference-catalog" data-font-controls="docs-native-formatting"><OfficeRibbon groups={docsRibbonCatalog[activeTab].map(group=>({...group,items:group.items.map(adapt)}))} onCommand={dispatch} renderControl={control} ariaLabel={'Docs '+activeTab+' ribbon'}/></div>;
}

/** Per-slot native page controls retain the existing layout dialog keyboard contract. */
function DocsLayoutSlot({label,layout,onChange}:{label:'Margins'|'Orientation'|'Size';layout:DocsPageLayout;onChange:(layout:DocsPageLayout)=>void}){
 const[open,setOpen]=useState(false),[position,setPosition]=useState({top:0,left:0});const button=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null),anchor=useRef({left:0,top:0});
 const options=label==='Margins'?Object.keys(marginPresets):label==='Orientation'?['Portrait','Landscape']:Object.keys(paperSizes);
 useEffect(()=>{
  if(!open)return;
  menu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({preventScroll:true});
  if(!menu.current?.contains(document.activeElement))menu.current?.querySelector('button')?.focus({preventScroll:true});
  const outside=(event:Event)=>{if(!menu.current?.contains(event.target as Node)&&!button.current?.contains(event.target as Node))setOpen(false)};
  const dismiss=()=>setOpen(false);
  const scroll=(event:Event)=>{
   if(menu.current?.contains(event.target as Node))return;
   // Opening may follow browser auto-scroll before its queued scroll event arrives.
   // Close only when our anchor moved after the actual opening measurement.
   const rect=button.current?.getBoundingClientRect();
   if(!rect||Math.abs(rect.left-anchor.current.left)>.5||Math.abs(rect.top-anchor.current.top)>.5)setOpen(false);
  };
  document.addEventListener('pointerdown',outside);window.addEventListener('resize',dismiss);document.addEventListener('scroll',scroll,true);
  return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',dismiss);document.removeEventListener('scroll',scroll,true)};
 },[open]);
 function close(){setOpen(false);button.current?.focus({preventScroll:true})}
 return <div data-page-layout="docs-page-layout"><button ref={button} className="tool-btn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onMouseDown={event=>event.preventDefault()} onClick={()=>{const rect=button.current!.getBoundingClientRect();anchor.current={left:rect.left,top:rect.top};setPosition({top:rect.bottom+4,left:Math.max(4,Math.min(rect.left,window.innerWidth-280))});setOpen(!open)}}>{label}</button>{open&&createPortal(<div ref={menu} role="menu" className="docs-page-layout-menu" aria-label={label+' options'} style={{position:'fixed',...position}} onKeyDown={event=>{const buttons=[...menu.current!.querySelectorAll<HTMLButtonElement>('button')],index=buttons.indexOf(document.activeElement as HTMLButtonElement);if(event.key==='Escape'){event.preventDefault();close()}if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus({preventScroll:true})}if(event.key==='Tab')setOpen(false)}}>{options.map(option=>{const selected=label==='Margins'?Object.entries(marginPresets[option as keyof typeof marginPresets]).every(([key,value])=>Math.abs(layout.margins[key as keyof DocsPageLayout['margins']]-value)<.02):label==='Orientation'?layout.orientation===option:layout.size===option;return <button key={option} role="menuitemradio" aria-checked={selected} onClick={()=>{onChange(label==='Margins'?{...layout,margins:{...marginPresets[option as keyof typeof marginPresets]}}:label==='Orientation'?{...layout,orientation:option as DocsPageLayout['orientation']}:{...layout,size:option as DocsPageLayout['size']});close()}}><strong>{option}</strong></button>})}</div>,document.body)}</div>;
}
