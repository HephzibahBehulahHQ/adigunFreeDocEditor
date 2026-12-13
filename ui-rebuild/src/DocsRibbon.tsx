import {docsBreakCommands,canInsertDocsBreak,insertDocsBreak} from './docs-breaks';
import {createDocsParagraphSettingsSession,DocsParagraphSettingsBody,DocsParagraphSettingsFooter} from './DocsParagraphSettingsApply';
import {createDocsFontSettingsSession,DocsFontSettingsBody,DocsFontSettingsFooter} from './DocsFontSettingsApply';
import './docs-interface.css';
import {DocsPageColorControl} from './DocsPageColorControl';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Editor} from '@tiptap/core';
import type {ReactNode} from 'react';
import type {DocsViewState} from './docs-view';
import {OfficeRibbon,RibbonIcon,type OfficeRibbonItem} from './OfficeRibbon';
import {marginPresets,paperSizes,isDocsPageLayout,type DocsPageLayout} from './docs-page-layout';
import type {DocsRibbonTab} from './docs-ribbon-catalog';
import {docsVisibleRibbonCatalog as docsRibbonCatalog,docsVisibleRibbonCommand as docsRibbonCommand,docsNewMenuIds} from './docs-visible-menus';
import {DocsFeatureOptions,DocsTableGrid} from './DocsFeatureOptions';
import {insertDocsTable} from './docs-engine';
import {runDocsAction} from './docs-history';
import {docFontFamilies,docPointSizes,readDocsFormat} from './docs-format';
import {DocsCaseControl} from './DocsCaseControl';
import {DocsSpacingControl} from './DocsSpacingControl';
import {DocsRibbonPopover} from './DocsRibbonPopover';
import {DocsShadingControl} from './DocsShadingControl';
import {DocsBordersControl} from './DocsBordersControl';
import {DocsSelectControl} from './DocsSelectControl';
import {selectedDocsStyle,canApplyDocsStyle} from './docs-styles';
import {DocsFormatPainter} from './DocsFormatPainter';
import {writeDocsClipboard,readDocsClipboard} from './docs-clipboard';
import {docsCaseModes,changeDocsCase} from './docs-case';
import {docsSelectionActions,selectDocsContent} from './docs-selection';
import {setDocsSpacing,setDocsSpacingBatch} from './docs-spacing';

export interface DocsRibbonProps {
 editor:Editor|undefined;tab:string;fontSettingsAccessKey?:string;fontSettingsBlocked?:boolean;fontSettingsAllowed?:()=>boolean;fullscreen?:boolean;fullscreenAvailable?:boolean;pictureBusy?:boolean;view?:DocsViewState;onViewCommand?:(id:string)=>void;layout?:DocsPageLayout;onLayoutChange?:(layout:DocsPageLayout)=>void;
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
const dialogs:Record<string,string>={'Table':'Table','Pictures':'Picture','Link':'Link','Symbol':'Symbol','Bookmark':'Bookmark','Cross-reference':'Cross-reference','Word Count':'Word Count','Find and Replace':'Find & Replace'};
const controls=new Set(['font-family','font-size','change-case','paragraph-spacing','styles','highlight-color','font-color','shading','borders','select','paste']);
const docsCommandIcons:Record<string,string>={
 'Full Screen Mode':'Maximize',
 'Margins':'PanelTop','Orientation':'MoveHorizontal','Size':'FileText','Columns':'Columns3','Text Direction':'ArrowDown','Themes':'Palette','Page Borders':'Square','Page Color':'PaintBucket','Watermark':'Droplets','Genko Setting':'TableProperties','Line Numbers':'ListOrdered','Section Pane':'PanelLeft','Delete Section':'Delete',
 'Table of Contents':'ListTree','Update Table':'RotateCw','Table of Contents Levels':'ListOrdered','Insert Footnote':'Superscript','Previous Footnote':'ArrowLeft','Next Footnote':'ArrowRight','Insert Endnote':'Brackets','Previous Endnote':'ArrowLeft','Next Endnote':'ArrowRight','Footnote/Endnote Separator':'ListFilter',Citations:'Quote','Literature Library':'BookOpen',Captions:'Image','Insert Table of Figures':'TableProperties','Cross-reference':'ArrowLeftRight','Mark Entry':'Braces','Insert Index':'ListTree','Update Index':'RotateCw','Mail Merge':'Mail',
 Compare:'Columns2',Thesaurus:'BookOpen','Delete':'MessageSquareX','Previous Comment':'ArrowLeft','Next Comment':'ArrowRight','Track Changes':'FilePenLine','Final Showing Markup':'ListFilter','Show Markup':'ListChecks',Review:'PanelLeft',Accept:'FileCheck',Reject:'FileX','Previous Change':'ArrowLeft','Next Change':'ArrowRight',Draw:'PenLine','Restrict Editing':'LockKeyhole',
 'Read Mode':'Play','Page Layout':'FileText',Outline:'ListTree','Web Layout':'Globe','Navigation Pane':'PanelLeft',Ruler:'Ruler','Page Width':'MoveHorizontal','Single Page':'File','Multiple Pages':'Files','Eye Protection Mode':'Eye','Arrange All':'PanelsTopLeft','New Window':'FilePlus','Split Window':'Columns2','View Side by Side':'Columns2','Synchronous Scrolling':'ArrowUpDown','Reset Position':'RotateCcw',
 'Run Macro':'CodeXml','Macro Security':'Shield','Add-ins':'Boxes','COM Add-ins':'Box','Adigun Add-ins':'CodeXml','Development Tools':'CodeXml','Export to Image':'FileImage','Image to Text':'ScanLine','Screenshot and OCR':'ScanLine','Output Conversion':'ArrowLeftRight','Screen Recorder':'Video',Tools:'Settings',
 'Text Effects':'Type','Text border icon':'Square','Character spacing icon':'ArrowLeftRight','Horizontal arrows icon':'ArrowLeftRight','Sort icon':'ArrowDownAZ','Ruler icon':'Ruler','Document formatting icon':'Text','Overlapping pages icon':'Copy',
 'Grow Font':'AArrowUp','Shrink Font':'AArrowDown','Change Case':'CaseSensitive','Clear Formatting':'Eraser',
 Bold:'Bold',Italic:'Italic',Underline:'Underline',Strikethrough:'Strikethrough',Subscript:'Subscript',Superscript:'Superscript',
 'Styles Gallery':'ChevronDown','Text Highlight Color':'Highlighter','Font Color':'Baseline',Bullets:'List',Numbering:'ListOrdered','Multilevel List':'ListTree',
 'Decrease Indent':'IndentDecrease','Increase Indent':'IndentIncrease','Align Left':'AlignLeft',Center:'AlignCenter','Align Right':'AlignRight',Justify:'AlignJustify','Distributed Alignment':'AlignHorizontalDistributeCenter','Line & Paragraph Spacing':'ArrowUpDown',Shading:'PaintBucket',Borders:'Grid2X2',
 'Find and Replace':'Search','AI Spell Check':'SpellCheck','Parallel Translate':'Languages',Select:'MousePointer2','Select & Translate':'Languages','AI Formatting':'Sparkles',
 'Blank Page':'FilePlus','Cover Page':'FileText',Breaks:'Section','Page Number':'Hash','Header & Footer':'PanelBottom',Table:'Table',Pictures:'Image',Document:'FileText',Screenshot:'Camera',Shapes:'Shapes',Icons:'Boxes','Text Box':'TextCursorInput',WordArt:'Type',Chart:'ChartColumn','Adigun Art':'Network',Symbol:'Omega',Equation:'Radical',Comment:'MessageSquarePlus',Envelopes:'Mail',Link:'Link',Bookmark:'Bookmark','Quick Parts':'FileBox',Attachments:'Paperclip','Drop Cap':'CaseSensitive',Resources:'Library',
};
const docsStackedLabels=new Set(['Previous Footnote','Next Footnote','Previous Endnote','Next Endnote','Insert Table of Figures','Cross-reference','Insert Index','Update Index','Previous Comment','Next Comment','Previous Change','Next Change','100%','Page Width','Single Page','Multiple Pages','New Window','Split Window','Synchronous Scrolling','Reset Position']);
const supportedViewIds=new Set(['docs.view.full-screen-mode','docs.view.ruler','docs.view.navigation-pane','docs.view.gridlines','docs.view.eye-protection-mode','docs.view.zoom','docs.view.100','docs.view.page-width']);
const styleNames=new Set(['Normal','No Spacing','Heading 1','Heading 2','Heading 3','Title','Subtitle']);
/** Full reference catalog with genuine engines enabled; unsupported services remain explicitly unavailable. */
export function DocsRibbon({editor,tab,onAction,onCommand,onMessage,layout,onLayoutChange,view,onViewCommand,pictureBusy=false,fullscreen=false,fullscreenAvailable=false,fontSettingsAccessKey,fontSettingsBlocked=false,fontSettingsAllowed}:DocsRibbonProps){
 const [fontSettingsSession]=useState(createDocsFontSettingsSession);
 const [paragraphSettingsSession]=useState(createDocsParagraphSettingsSession);
 const breakContext=useRef({editor,key:fontSettingsAccessKey,blocked:fontSettingsBlocked||pictureBusy,allowed:fontSettingsAllowed});
 breakContext.current={editor,key:fontSettingsAccessKey,blocked:fontSettingsBlocked||pictureBusy,allowed:fontSettingsAllowed};
 const breakContextAllowed=()=>{const current=breakContext.current;return current.editor===editor&&current.key===fontSettingsAccessKey&&!current.blocked&&current.allowed?.()!==false};
 const breakAllowed=()=>breakContextAllowed()&&!document.querySelector('dialog[open],[role=dialog][aria-modal=true],[role=alertdialog][aria-modal=true]');
 const activeTab=Object.hasOwn(docsRibbonCatalog,tab)?tab as DocsRibbonTab:'Home';
 const selection=editor?readDocsFormat(editor):{fontFamily:'Calibri',fontSizePt:11,color:'#000000',highlight:'#fff09b'};
 function canRun(item:OfficeRibbonItem){
  if(Object.hasOwn(docsBreakCommands,item.id))return breakContextAllowed()&&canInsertDocsBreak(editor,docsBreakCommands[item.id]);
  if(docsNewMenuIds.has(item.id)&&item.id!=='docs.insert.table.insert-table')return false;
  if(item.id==='docs.page-layout.page-color')return !!editor?.isEditable&&!!layout&&!!onLayoutChange;
  if(item.id==='docs.view.full-screen-mode')return !!view&&!!onViewCommand&&fullscreenAvailable;
  if(view&&onViewCommand&&supportedViewIds.has(item.id))return true;
  return !!editor&&((!!layout&&!!onLayoutChange&&['margins','orientation','paper-size','margin-top','margin-bottom','margin-left','margin-right'].includes(item.control??''))||nestedAction(item)!==undefined||controls.has(item.control??'')||!!actions[item.label]||!!dialogs[item.label]||styleNames.has(item.label)||['Format Painter','Cut','Copy','Blank Page'].includes(item.label));
 }
 function nestedAction(item:OfficeRibbonItem):(()=>void)|undefined {
  const id=item.id;
  if(Object.hasOwn(docsBreakCommands,id))return ()=>{if(insertDocsBreak(editor,docsBreakCommands[id],breakAllowed))editor?.view.focus()};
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
  if(id==='docs.insert.table.table-grid-1-10-columns-1-8-rows'||id==='docs.insert.table.insert-table')return ()=>onCommand('Table');
  if(id==='docs.home.find-and-replace.find'||id==='docs.home.find-and-replace.replace')return ()=>onCommand('Find & Replace');
  return undefined;
 }
 function adapt(item:OfficeRibbonItem):OfficeRibbonItem{
  const children=item.children?.map(adapt);
  const direct=canRun(item);
  const available=direct||!!children?.length;
  const marks:Record<string,string>={Bold:'bold',Italic:'italic',Underline:'underline',Strikethrough:'strike',Subscript:'subscript',Superscript:'superscript'};
  const align:Record<string,string>={'Align Left':'left',Center:'center','Align Right':'right',Justify:'justify'};
  const viewChecked:Record<string,boolean|undefined>={'docs.view.full-screen-mode':fullscreen,'docs.view.ruler':view?.ruler,'docs.view.navigation-pane':view?.navigation,'docs.view.gridlines':view?.gridlines,'docs.view.eye-protection-mode':view?.eyeProtection,'docs.view.page-width':view?.fitWidth,'docs.view.100':view?view.zoom===100&&!view.fitWidth:undefined};
  const effectiveEmphasis=item.label==='Bold'&&'bold' in selection?selection.bold===true:item.label==='Italic'&&'italic' in selection?selection.italic===true:undefined;
  const checked=effectiveEmphasis!==undefined?effectiveEmphasis:view&&Object.hasOwn(viewChecked,item.id)?viewChecked[item.id]:marks[item.label]?editor?.isActive(marks[item.label])??false:align[item.label]?editor?.isActive({textAlign:align[item.label]})??false:item.checked;
  const label=item.label.replace(/ \(unverified tooltip\)/g,'');
  const styleChoice=item.id.startsWith('docs.home.styles-gallery.');
  const styleEnabled=!!editor&&canApplyDocsStyle(editor);
  return {...item,inspectDisabled:Object.hasOwn(docsBreakCommands,item.id)?false:item.inspectDisabled,size:docsStackedLabels.has(item.label)?'small':item.size,nativeMenu:['font-family','font-size','change-case','select','margins','orientation','paper-size'].includes(item.control??''),label,icon:docsCommandIcons[item.label.replace(/\s*\(unverified tooltip\)/g,'')]??item.icon,children,checked:styleChoice?(editor?selectedDocsStyle(editor)===item.label:false):checked,kind:styleChoice?'radio':item.control==='styles'?'button':view&&onViewCommand&&supportedViewIds.has(item.id)?(item.kind??'button'):children?.length&&!direct?'button':item.kind,disabled:item.label==='Pictures'&&pictureBusy|| (styleChoice?!styleEnabled:!available),disabledReason:Object.hasOwn(docsBreakCommands,item.id)&&!direct?'Place the cursor in editable document text and close any open dialog.':item.label==='Pictures'&&pictureBusy?'Opening the selected picture.':(styleChoice?styleEnabled:available)?undefined:!editor?'Open an editable document first.':'This command is not available in this editor yet.'};
 }
 function dispatch(id:string){
  const item=docsRibbonCommand(id);if(!item)return;
  if(id==='docs.view.full-screen-mode'&&!fullscreenAvailable)return;
  if(view&&onViewCommand&&supportedViewIds.has(id)){onViewCommand(id);return;}
  if(!editor)return;
  const nested=nestedAction(item);if(nested){nested();return;}
  if(actions[item.label]){onAction(actions[item.label]);return;}
  if(styleNames.has(item.label)){onAction('docStyle',item.label);return;}
  if(item.label==='Paste'){void readDocsClipboard(editor,'source').catch(error=>onMessage(error instanceof Error?error.message:'Paste failed.'));return;}
  if(item.label==='Blank Page'){onAction('pageBreak');return;}
  if(item.label==='Cut'||item.label==='Copy'){
   void writeDocsClipboard(editor,item.label==='Cut').catch(error=>onMessage(error instanceof Error?error.message:'Clipboard access failed.'));return;
  }
  if(dialogs[item.label])onCommand(dialogs[item.label]);
 }
 function control(item:OfficeRibbonItem):ReactNode|undefined{
  if(item.id==='docs.page-layout.page-color'&&layout&&onLayoutChange)return <DocsPageColorControl editor={editor} layout={layout} onChange={onLayoutChange}/>;
  if(item.id==='docs.home.normal'||item.id==='docs.home.heading-1'){const selected=editor?selectedDocsStyle(editor):null;return <div className="docs-reference-style-preview" data-style-gallery="docs-named-styles"><button className={selected===item.label?'selected':''} data-style-name={item.label} aria-label={'Apply style '+item.label} aria-pressed={selected===item.label} title={'Apply '+item.label} disabled={!editor||!canApplyDocsStyle(editor)} onMouseDown={event=>event.preventDefault()} onClick={()=>onAction('docStyle',item.label)}><strong className={item.label==='Heading 1'?'heading-sample':''}>{item.label}</strong></button></div>;}
  if(item.label==='Format Painter')return <DocsFormatPainter editor={editor} onMessage={onMessage}/>;
  if(layout&&onLayoutChange&&['margins','orientation','paper-size'].includes(item.control??''))return <DocsLayoutSlot command={item} label={item.label as 'Margins'|'Orientation'|'Size'} layout={layout} onChange={onLayoutChange}/>;
  if(layout&&onLayoutChange&&item.control?.startsWith('margin-')){const side=item.control.slice(7) as keyof DocsPageLayout['margins'];return <label className="docs-ribbon-margin-control"><span>{side[0].toUpperCase()+side.slice(1)}:</span><input aria-label={side[0].toUpperCase()+side.slice(1)+' margin (inches)'} type="number" min="0" max={100/25.4} step="0.01" value={Number((layout.margins[side]/25.4).toFixed(4))} onChange={event=>{const value=event.currentTarget.valueAsNumber;if(!Number.isFinite(value))return;const next={...layout,margins:{...layout.margins,[side]:value*25.4}};if(isDocsPageLayout(next))onLayoutChange(next);else onMessage('Margins must leave at least 20 mm of usable page content.')}}/><span>in</span></label>;}
  switch(item.control){
   case 'paste':return undefined;
   case 'font-family':{
    const family=selection.fontFamily??'';
    return <select aria-label="Font family" disabled={!editor} value={family} onChange={event=>onAction('fontName',event.target.value)}>{!family&&<option value="" aria-label="Mixed font families"/>}{family&&!docFontFamilies.includes(family)&&<option value={family}>{family}</option>}{docFontFamilies.map(font=><option key={font} data-ribbon-command={item.children?.find(choice=>choice.label===font)?.id}>{font}</option>)}</select>;
   }
   case 'font-size':{
    const size=selection.fontSizePt===null?'':selection.fontSizePt+'pt';
    return <select aria-label="Font size" disabled={!editor} value={size} onChange={event=>onAction('fontSize',event.target.value)}>{!size&&<option value="" aria-label="Mixed font sizes"/>}{selection.fontSizePt!==null&&!docPointSizes.includes(selection.fontSizePt)&&<option value={size}>{selection.fontSizePt}</option>}{docPointSizes.map(points=><option key={points} value={points+'pt'} data-ribbon-command={item.children?.find(choice=>choice.label===String(points))?.id}>{points}</option>)}</select>;
   }
   case 'change-case':return <DocsCaseControl editor={editor} ribbonChoices={item.children}/>;
   case 'paragraph-spacing':return <DocsSpacingControl editor={editor}/>;
   case 'shading':return <DocsRibbonPopover label="Shading" icon="PaintBucket" editor={editor}><DocsShadingControl editor={editor}/></DocsRibbonPopover>;
   case 'borders':return <DocsRibbonPopover label="Borders" icon="Grid2X2" editor={editor}><DocsBordersControl editor={editor}/></DocsRibbonPopover>;
   case 'select':return <DocsSelectControl editor={editor} ribbonChoices={item.children}/>;
   case 'styles':return undefined;
   case 'font-color':return <label title="Text color" className="color-input"><b>A</b><input aria-label="Text color" type="color" disabled={!editor} value={selection.color} onChange={event=>onAction('foreColor',event.target.value)}/></label>;
   case 'highlight-color':return <label title="Text highlight" className="color-input"><span>Highlight</span><input aria-label="Text highlight color" type="color" disabled={!editor} value={selection.highlight} onChange={event=>onAction('hiliteColor',event.target.value)}/></label>;
   default:return undefined;
  }
 }
 return <div className="docs-font-controls docs-reference-ribbon" data-docs-ribbon="reference-catalog" data-font-controls="docs-native-formatting" data-docs-clipboard={activeTab==='Home'?'docs-clipboard':undefined}><OfficeRibbon inspectUnavailable={!pictureBusy} renderPlaceholder={item=>item.id==='docs.home.font.dialog'?<DocsFontSettingsBody key={item.id} editor={editor} seed={selection} accessKey={fontSettingsAccessKey} session={fontSettingsSession}/>:item.id==='docs.home.paragraph.dialog'?<DocsParagraphSettingsBody key={item.id} editor={editor} accessKey={fontSettingsAccessKey} session={paragraphSettingsSession}/>:<DocsFeatureOptions key={item.id} item={item} format={selection}/>} renderFeatureFooter={(item,close)=>item.id==='docs.home.font.dialog'?<DocsFontSettingsFooter editor={editor} session={fontSettingsSession} accessKey={fontSettingsAccessKey} blocked={pictureBusy||fontSettingsBlocked} allowed={fontSettingsAllowed} close={close}/>:item.id==='docs.home.paragraph.dialog'?<DocsParagraphSettingsFooter editor={editor} session={paragraphSettingsSession} accessKey={fontSettingsAccessKey} blocked={pictureBusy||fontSettingsBlocked} allowed={fontSettingsAllowed} close={close}/>:undefined} renderMenuHeader={(id,close)=>id==='docs.insert.table'&&editor?.isEditable?<DocsTableGrid onChoose={(rows,columns)=>{if(editor?.isEditable){if(runDocsAction(editor,()=>insertDocsTable(editor,rows,columns))){close(false);editor.view.focus()}else{onMessage('A table cannot be inserted at the current selection.');close()}}}}/>:undefined} groups={docsRibbonCatalog[activeTab].map(group=>({...group,launcher:activeTab==='Home'&&['Clipboard','Font','Paragraph'].includes(group.label)?{id:group.id+'.dialog',label:group.label+' settings',disabled:true,disabledReason:'Not connected yet. The source interface exposes this settings dialog launcher.'}:activeTab==='References'&&group.id==='docs.references.footnotes'?{id:'docs.references.footnotes.dialog',label:'Footnote and Endnote',disabled:true}:undefined,items:group.items.map(adapt)}))} onCommand={dispatch} renderControl={control} ariaLabel={'Docs '+activeTab+' ribbon'}/></div>;
}

/** Per-slot native page controls retain the existing layout dialog keyboard contract. */
function DocsLayoutSlot({label,layout,onChange,command}:{command:OfficeRibbonItem;label:'Margins'|'Orientation'|'Size';layout:DocsPageLayout;onChange:(layout:DocsPageLayout)=>void}){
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
 return <div className="docs-ribbon-page-slot" data-page-layout="docs-page-layout"><button data-ribbon-command={command.id} ref={button} className="tool-btn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onMouseDown={event=>event.preventDefault()} onClick={()=>{const rect=button.current!.getBoundingClientRect();anchor.current={left:rect.left,top:rect.top};setPosition({top:rect.bottom+4,left:Math.max(4,Math.min(rect.left,window.innerWidth-280))});setOpen(!open)}}><RibbonIcon name={label==='Margins'?'PanelTop':label==='Orientation'?'MoveHorizontal':'FileText'} size={24}/><span>{label}</span><RibbonIcon name="ChevronDown" size={11}/></button>{open&&createPortal(<div ref={menu} role="menu" className="docs-page-layout-menu" aria-label={label+' options'} style={{position:'fixed',...position}} onKeyDown={event=>{const buttons=[...menu.current!.querySelectorAll<HTMLButtonElement>('button')],index=buttons.indexOf(document.activeElement as HTMLButtonElement);if(event.key==='Escape'){event.preventDefault();close()}if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus({preventScroll:true})}if(event.key==='Tab')setOpen(false)}}>{options.map(option=>{const selected=label==='Margins'?Object.entries(marginPresets[option as keyof typeof marginPresets]).every(([key,value])=>Math.abs(layout.margins[key as keyof DocsPageLayout['margins']]-value)<.02):label==='Orientation'?layout.orientation===option:layout.size===option;return <button key={option} data-ribbon-command={command.children?.find(child=>child.label===option)?.id} role="menuitemradio" aria-checked={selected} onClick={()=>{onChange(label==='Margins'?{...layout,margins:{...marginPresets[option as keyof typeof marginPresets]}}:label==='Orientation'?{...layout,orientation:option as DocsPageLayout['orientation']}:{...layout,size:option as DocsPageLayout['size']});close()}}><strong>{option}</strong></button>})}</div>,document.body)}</div>;
}
