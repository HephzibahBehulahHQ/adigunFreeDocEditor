import {galleryVerticalNeighbor} from './ribbon-gallery-navigation';
import {Circle,Quote,Brackets,Braces,Globe,FileX} from 'lucide-react';
import {Blocks,Package,ScanText,ArrowRightLeft} from 'lucide-react';
import {Fragment,useEffect,useLayoutEffect,useRef,useState,type ReactNode,type KeyboardEvent} from 'react';
import {createPortal} from 'react-dom';
import {AlignLeft,AlignCenter,AlignRight,ArrowDown,ArrowUp,ArrowLeft,ArrowRight,AudioLines,BookOpen,Bookmark,Bold,Check,ChartColumn,ChevronDown,ChevronRight,Clipboard,Code,Columns,Copy,Crop,Download,File,FileImage,FilePlus,FileText,FolderOpen,Grid2X2,Highlighter,Image,Indent,Italic,Layout,Link,List,Lock,Mail,MessageSquare,Mic,Monitor,Palette,PanelLeft,Play,Plus,Printer,RotateCcw,Save,Scissors,Search,Settings,Shapes,Shield,SlidersHorizontal,Sparkles,SpellCheck,Square,Strikethrough,Table,Text,Type,Underline,Upload,Video,Volume2,WandSparkles,ZoomIn,type LucideIcon} from 'lucide-react';
import {AArrowUp,AArrowDown,Eraser,Sun,Superscript,Subscript,Baseline,ListOrdered,IndentDecrease,IndentIncrease,ArrowDownAZ,ArrowDownUp,Columns2,AlignJustify,AlignHorizontalDistributeCenter,AlignVerticalJustifyCenter,TextSelect,Layers,MousePointer2,Languages,Network,Library,Omega,Sigma,PanelBottom,MousePointerClick,FileBox,Paperclip,Maximize,PanelRight,Presentation,MessageSquarePlus,MessageSquareOff,PanelsTopLeft,NotebookPen,Ruler,Move,Box,Boxes,CodeXml,BadgeCheck,ImagePlus,History,ListPlus,ListTree,Hand,TextCursor,Camera,ZoomOut,Scan,MoveHorizontal,ScanLine,ScrollText,FilePenLine,Sheet,Minimize,FileDown,FileUp,Eye,EyeOff,AlignVerticalSpaceAround,Split,Combine,FileSearch,ListFilter,WrapText,Percent,Hash,FunctionSquare,Calculator,Filter,ArrowDownWideNarrow,ArrowUpNarrowWide,Ungroup,Merge,FileCheck,FileSignature,ShieldCheck,FileLock,LockKeyhole,PenLine} from 'lucide-react';
import {ArrowDownToLine,ArrowLeftRight,ArrowUpDown,ArrowUpZA,Calendar,Captions,CaseSensitive,ChartNoAxesCombined,ChevronLeft,ChevronsLeft,ChevronsRight,ClipboardPaste,Columns3,CopyMinus,Currency,Delete,DollarSign,Droplets,Edit,Expand,Files,GitBranch,Heading,Images,ListChecks,Locate,MessageSquareX,MessagesSquare,Navigation,PanelTop,Radical,Replace,RotateCw,Rows3,Scale,Section,Spline,Stamp,StickyNote,TableProperties,TextCursorInput,View,Weight,WholeWord} from 'lucide-react';
import {Pen,X,Signature,Paintbrush,PaintBucket,AlignVerticalJustifyStart,AlignVerticalJustifyEnd} from 'lucide-react';
import {Trash2,Folder,SquarePlay} from 'lucide-react';
import './office-ribbon.css';

export interface OfficeRibbonItem {
 id:string; label:string; icon?:string; children?:readonly OfficeRibbonItem[];
 kind?:'button'|'split'|'check'|'radio'; size?:'large'|'small'; disabled?:boolean;
 /** Connected actions can remain truly disabled instead of opening inspection. */
 inspectDisabled?:boolean;
 disabledReason?:string; primaryDisabled?:boolean; checked?:boolean; control?:string; nativeMenu?:boolean; separatorBefore?:boolean;headingBefore?:string;menuColumns?:number;
}
export interface OfficeRibbonGroup {id:string;label:string;items:readonly OfficeRibbonItem[];launcher?:OfficeRibbonItem}
export interface OfficeRibbonTab {id:string;label:string;groups:readonly OfficeRibbonGroup[]}
export interface OfficeRibbonProps {
 groups:readonly OfficeRibbonGroup[];onCommand:(id:string)=>void;
 renderControl?:(item:OfficeRibbonItem)=>ReactNode|undefined;ariaLabel?:string;
 /** Expose unavailable commands for interface review; never dispatch their processing. */
 inspectUnavailable?:boolean;renderPlaceholder?:(item:OfficeRibbonItem)=>ReactNode;
 renderMenuHeader?:(ownerId:string,close:(restoreFocus?:boolean)=>void)=>ReactNode;
 renderMenuItem?:(item:OfficeRibbonItem)=>ReactNode|undefined;
 /** Only connected feature panels supply actions; absent callbacks keep the unavailable default. */
 renderFeatureFooter?:(item:OfficeRibbonItem,close:(restoreFocus?:boolean)=>void)=>ReactNode|undefined;
}

/** Count every placed command, including nested menu entries, without claiming engine support. */
export function inventoryOfficeRibbon(tabs:readonly OfficeRibbonTab[]){
 const errors:string[]=[];const placements=new Set<string>();let groupCount=0,commandCount=0;
 const perTab=tabs.map(tab=>{
  if(placements.has(`tab:${tab.id}`))errors.push(`Duplicate tab id: ${tab.id}`);placements.add(`tab:${tab.id}`);
  let count=0;
  for(const group of tab.groups){
   groupCount++;const groupKey=`group:${tab.id}:${group.id}`;
   if(placements.has(groupKey))errors.push(`Duplicate group id: ${tab.id}/${group.id}`);placements.add(groupKey);
   const visit=(items:readonly OfficeRibbonItem[])=>{for(const item of items){
    const key=`command:${tab.id}:${item.id}`;
    if(placements.has(key))errors.push(`Duplicate command placement: ${tab.id}/${item.id}`);placements.add(key);
    count++;commandCount++;if(!item.id.trim()||!item.label.trim())errors.push(`Empty command id or label in ${tab.id}/${group.id}`);
    if(item.children)visit(item.children);
   }};visit(group.items);
  }
  return {id:tab.id,groups:tab.groups.length,commands:count};
 });
 return {tabs:tabs.length,groups:groupCount,commands:commandCount,perTab,errors};
}

const icons:Record<string,LucideIcon>={Circle,Quote,Brackets,Braces,Globe,FileX,AlignVerticalJustifyStart,AlignVerticalJustifyEnd,Signature,ArrowDownToLine,ArrowLeftRight,ArrowUpDown,ArrowUpZA,Calendar,Captions,CaseSensitive,ChartNoAxesCombined,ChevronLeft,ChevronsLeft,ChevronsRight,ClipboardPaste,Columns3,CopyMinus,Currency,Delete,DollarSign,Droplets,Edit,Expand,Files,GitBranch,Heading,Images,ListChecks,Locate,MessageSquareX,MessagesSquare,Navigation,PanelTop,Radical,Replace,RotateCw,Rows3,Scale,Section,Spline,Stamp,StickyNote,TableProperties,TextCursorInput,View,Weight,WholeWord,AArrowUp,AArrowDown,Eraser,Sun,Superscript,Subscript,Baseline,ListOrdered,IndentDecrease,IndentIncrease,ArrowDownAZ,ArrowDownUp,Columns2,AlignJustify,AlignHorizontalDistributeCenter,AlignVerticalJustifyCenter,TextSelect,Layers,MousePointer2,Languages,Network,Library,Omega,Sigma,PanelBottom,MousePointerClick,FileBox,Paperclip,Maximize,PanelRight,Presentation,MessageSquarePlus,MessageSquareOff,PanelsTopLeft,NotebookPen,Ruler,Move,Box,Boxes,CodeXml,BadgeCheck,ImagePlus,History,ListPlus,ListTree,Hand,TextCursor,Camera,ZoomOut,Scan,MoveHorizontal,ScanLine,ScrollText,FilePenLine,Sheet,Minimize,FileDown,FileUp,Eye,EyeOff,AlignVerticalSpaceAround,Split,Combine,FileSearch,ListFilter,WrapText,Percent,Hash,FunctionSquare,Calculator,Filter,ArrowDownWideNarrow,ArrowUpNarrowWide,Ungroup,Merge,FileCheck,FileSignature,ShieldCheck,FileLock,LockKeyhole,PenLine,AlignLeft,AlignCenter,AlignRight,ArrowDown,ArrowUp,ArrowLeft,ArrowRight,AudioLines,BookOpen,Bookmark,Bold,Check,ChartColumn,ChevronDown,Clipboard,Code,Columns,Copy,Crop,Download,File,FileImage,FilePlus,FileText,FolderOpen,Grid2X2,Highlighter,Image,Indent,Italic,Layout,Link,List,Lock,Mail,MessageSquare,Mic,Monitor,Palette,PanelLeft,Play,Plus,Printer,RotateCcw,Save,Scissors,Search,Settings,Shapes,Shield,SlidersHorizontal,Sparkles,SpellCheck,Square,Strikethrough,Table,Text,Type,Underline,Upload,Video,Volume2,WandSparkles,ZoomIn,Blocks,Package,ScanText,ArrowRightLeft,ChevronRight,Pen,X,Trash2,Folder,SquarePlay,Paintbrush,PaintBucket};
const aliases:Record<string,string>={Paste:'Clipboard',Cut:'Scissors',Undo:'RotateCcw',Redo:'RotateCcw',Picture:'Image',Pictures:'Image',Font:'Type',TextBox:'Text',Chart:'ChartColumn',BarChart3:'ChartColumn',Table2:'Table',FileSpreadsheet:'Grid2X2',Presentation:'Monitor',LayoutTemplate:'Layout',Languages:'BookOpen',Sigma:'Type',Calculator:'Grid2X2',PenTool:'Highlighter',Pencil:'Highlighter',Paintbrush:'Palette',PaintBucket:'Palette',Maximize:'Monitor',ExternalLink:'Link',RefreshCw:'RotateCcw',Trash2:'Scissors',CheckCheck:'Check'};
export function RibbonIcon({name,size=21}:{name?:string;size?:number}){
 if(name==='DecimalsArrowRight'||name==='DecimalsArrowLeft')return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><text x="3" y="11" fill="currentColor" fontSize="11" fontFamily="Arial,sans-serif">.00</text><path d={name==='DecimalsArrowRight'?'M4 17h15m-4-4 4 4-4 4':'M20 17H5m4-4-4 4 4 4'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
 const raw=name??'SlidersHorizontal';const normalized=raw.replace(/(^|-)([a-z])/g,(_,prefix:string,c:string)=>c.toUpperCase());
 const Icon=icons[raw]??icons[normalized]??icons[aliases[raw]??aliases[normalized]]??SlidersHorizontal;
 return <Icon size={size} strokeWidth={1.6} aria-hidden="true"/>;
}
/** Developer implementation notes stay in repository metadata, never public tooltips. */
function publicRibbonTitle(item:OfficeRibbonItem){const reason=item.disabledReason;return reason&& !/not implemented|not connected|not available in this editor yet|engine|not configured|configured real|simulat|supplemental shared|interface preview/i.test(reason)?reason:item.label;}
type OpenMenu={items:readonly OfficeRibbonItem[];anchor:HTMLElement;ownerId:string;anchorLeft:number;anchorTop:number;columns?:number};
export function OfficeRibbon({groups,onCommand,renderControl,ariaLabel='Document ribbon',inspectUnavailable=false,renderPlaceholder,renderMenuHeader,renderMenuItem,renderFeatureFooter}:OfficeRibbonProps){
 const [pending,setPending]=useState<OfficeRibbonItem|null>(null);const pendingTrigger=useRef<HTMLElement|null>(null),pendingPanel=useRef<HTMLDivElement>(null);
 const [menus,setMenus]=useState<OpenMenu[]>([]);const rootTrigger=useRef<HTMLElement|null>(null);
 const menuRefs=useRef<(HTMLDivElement|null)[]>([]);const ribbonRef=useRef<HTMLDivElement>(null);
 const portalHost=document.fullscreenElement??document.body;
 useEffect(()=>{const dismiss=()=>{if(menuRefs.current.some(panel=>panel))rootTrigger.current?.focus({preventScroll:true});if(pendingPanel.current)pendingTrigger.current?.focus({preventScroll:true});setMenus([]);setPending(null)};document.addEventListener('fullscreenchange',dismiss);return()=>document.removeEventListener('fullscreenchange',dismiss)},[]);
 const focusRequest=useRef<'first'|'last'|null>(null);
 function close(restore=false){setMenus([]);if(restore)rootTrigger.current?.focus({preventScroll:true});}
 function showPending(item:OfficeRibbonItem,anchor?:HTMLElement){pendingTrigger.current=anchor??rootTrigger.current??(document.activeElement instanceof HTMLElement?document.activeElement:null);close();setPending(item)}
 function closeFeature(restoreFocus=true){setPending(null);if(restoreFocus)pendingTrigger.current?.focus({preventScroll:true})}
 function closePending(){closeFeature()}
 function dispatch(item:OfficeRibbonItem,anchor?:HTMLElement){if(item.disabled||item.primaryDisabled){if(inspectUnavailable&&item.inspectDisabled!==false)showPending(item,anchor);return;}close();onCommand(item.id);}
 const hasMenu=(item:OfficeRibbonItem)=>!!item.children?.length||(inspectUnavailable&&item.kind==='split');
 const blocked=(item:OfficeRibbonItem)=>!!item.disabled&&(!inspectUnavailable||item.inspectDisabled===false);
 useEffect(()=>{
  if(!pending)return;pendingPanel.current?.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true});
  const key=(event:globalThis.KeyboardEvent)=>{event.stopPropagation();if(event.key==='F5'||(event.ctrlKey||event.metaKey)&&['s','p'].includes(event.key.toLowerCase()))event.preventDefault();if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closePending()}else if(event.key==='Tab'){const fields=[...pendingPanel.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')];const first=fields[0],last=fields.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}};
  const trap=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'||event.key==='Tab')key(event)};
  // Child React controls handle arrows/typing before the document bubble guard;
  // window-level editor shortcuts must still never see modal keystrokes.
  const isolate=(event:globalThis.KeyboardEvent)=>{event.stopPropagation();const target=event.target;const textField=target instanceof HTMLElement&&(target.isContentEditable||target.tagName==='TEXTAREA'||target.tagName==='INPUT'&&!['button','submit','reset','checkbox','radio','file','color','range','hidden','image'].includes((target as HTMLInputElement).type));if(event.key==='F5'||(event.ctrlKey||event.metaKey)&&(['s','p'].includes(event.key.toLowerCase())||!textField&&['z','y','x','c','v'].includes(event.key.toLowerCase())))event.preventDefault()};
  document.addEventListener('keydown',trap,true);document.addEventListener('keydown',isolate);return()=>{document.removeEventListener('keydown',trap,true);document.removeEventListener('keydown',isolate)};
 },[pending]);
 function open(item:OfficeRibbonItem,anchor:HTMLElement,level=-1,last=false){
  if(blocked(item)||!hasMenu(item))return;
  if(!item.children?.length){showPending({...item,label:item.label+' options',disabled:true},anchor);return;}
  if(level<0)rootTrigger.current=anchor;
  focusRequest.current=last?'last':'first';
  const rect=anchor.getBoundingClientRect();
  setMenus(old=>[...old.slice(0,level+1),{items:item.children!,anchor,ownerId:item.id,anchorLeft:rect.left,anchorTop:rect.top,columns:item.menuColumns?Math.max(1,Math.min(8,Math.floor(item.menuColumns))):undefined}]);
 }
 useLayoutEffect(()=>{
  menus.forEach((menu,index)=>{
   const panel=menuRefs.current[index];if(!panel)return;
   const rect=menu.anchor.getBoundingClientRect();const width=panel.offsetWidth,height=panel.offsetHeight;
   let x=index===0?rect.left:rect.right-2;let y=index===0?rect.bottom+3:rect.top;
   if(x+width>window.innerWidth-8)x=index===0?window.innerWidth-width-8:rect.left-width+2;
   x=Math.max(8,x);y=Math.max(8,Math.min(y,window.innerHeight-height-8));
   panel.style.left=`${x}px`;panel.style.top=`${y}px`;
  });
  if(focusRequest.current){const panel=menuRefs.current[menus.length-1];const buttons=panel?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
   const item=focusRequest.current==='last'?buttons?.[buttons.length-1]:buttons?.[0];if(item)item.focus({preventScroll:true});else panel?.focus({preventScroll:true});focusRequest.current=null;}
 },[menus]);
 useEffect(()=>{
  if(!menus.length)return;
  const outside=(event:PointerEvent)=>{const target=event.target as Node;if(menuRefs.current.some(panel=>panel?.contains(target))||rootTrigger.current?.contains(target))return;close();};
  const dismiss=()=>close();const scroll=(event:Event)=>{
   if(menuRefs.current.some(panel=>panel?.contains(event.target as Node)))return;
   // A click can open after its browser scroll but before that queued scroll event.
   // Dismiss only if the anchored control actually moved after opening.
   if(menus.some(menu=>{const rect=menu.anchor.getBoundingClientRect();return Math.abs(rect.left-menu.anchorLeft)>.5||Math.abs(rect.top-menu.anchorTop)>.5;}))close();
  };
  document.addEventListener('pointerdown',outside,true);window.addEventListener('resize',dismiss);window.addEventListener('blur',dismiss);document.addEventListener('scroll',scroll,true);
  return()=>{document.removeEventListener('pointerdown',outside,true);window.removeEventListener('resize',dismiss);window.removeEventListener('blur',dismiss);document.removeEventListener('scroll',scroll,true);};
 },[menus]);
 useEffect(()=>{const leaveStudio=()=>{if(!window.location.hash.startsWith('#studio')){setMenus([]);setPending(null)}};window.addEventListener('hashchange',leaveStudio);return()=>window.removeEventListener('hashchange',leaveStudio)},[]);
 const groupStructureKey=groups.map(group=>group.id).join('\u001f');
 useEffect(()=>{setMenus([]);setPending(null);},[groupStructureKey]);
 function menuKey(event:KeyboardEvent<HTMLDivElement>,level:number){
  const panel=menuRefs.current[level];if(!panel)return;
  const buttons=Array.from(panel.querySelectorAll<HTMLButtonElement>(':scope > button:not(:disabled)'));
  const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
  const columns=menus[level]?.columns;
  if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)||(columns&&['ArrowLeft','ArrowRight'].includes(event.key)&&!menus[level].items.find(item=>item.id===(document.activeElement as HTMLElement)?.dataset.commandId)?.children?.length)){
   event.preventDefault();if(columns&&(event.key==='ArrowDown'||event.key==='ArrowUp')){const id=galleryVerticalNeighbor(menus[level].items,new Set(buttons.map(button=>button.dataset.commandId!)),(document.activeElement as HTMLElement)?.dataset.commandId??'',columns,event.key==='ArrowDown'?'down':'up');buttons.find(button=>button.dataset.commandId===id)?.focus({preventScroll:true});return;}const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:['ArrowDown','ArrowRight'].includes(event.key)?(index+(event.key==='ArrowDown'?(columns??1):1))%buttons.length:(index-(event.key==='ArrowUp'?(columns??1):1)+buttons.length)%buttons.length;buttons[next]?.focus({preventScroll:true});
  }else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);
  }else if(event.key==='ArrowLeft'&&level>0){event.preventDefault();menus[level].anchor.focus({preventScroll:true});setMenus(old=>old.slice(0,level));
  }else if(event.key==='ArrowRight'){
   const button=document.activeElement as HTMLButtonElement;const item=menus[level].items.find(candidate=>candidate.id===button.dataset.commandId);
   if(item&&hasMenu(item)){event.preventDefault();open(item,button,level);}
  }else if(event.key==='Tab'){close();}
 }
 function control(item:OfficeRibbonItem){
  const custom=renderControl?.(item);if(custom!==undefined&&custom!==null)return <div key={item.id} className="office-ribbon-custom" data-ribbon-control={item.id} data-ribbon-command={item.id}>{custom}{!!item.children?.length&&!item.nativeMenu&&<button type="button" className="office-ribbon-dropdown" disabled={blocked(item)} title={publicRibbonTitle(item)} data-ribbon-command={item.id} data-command-id={item.id} aria-label={`${item.label} options`} aria-haspopup="menu" aria-expanded={menus[0]?.ownerId===item.id} onMouseDown={event=>event.preventDefault()} onClick={event=>menus[0]?.ownerId===item.id?close():open(item,event.currentTarget)} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();open(item,event.currentTarget,-1,event.key==='ArrowUp');}}}><ChevronDown size={12}/></button>}</div>;
  const dropdown=hasMenu(item);const expanded=menus[0]?.ownerId===item.id||pending?.id===item.id;
  const trigger=(event:React.MouseEvent<HTMLButtonElement>)=>dropdown?expanded?close():open(item,event.currentTarget):dispatch(item,event.currentTarget);
  const key=(event:KeyboardEvent<HTMLButtonElement>)=>{if(dropdown&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();open(item,event.currentTarget,-1,event.key==='ArrowUp');}};
  const label=<><RibbonIcon name={item.icon}/><span className="office-ribbon-label">{item.label}</span>{(item.kind==='check'||item.kind==='radio')&&<span className="office-ribbon-check" aria-hidden="true">{item.checked?<Check size={12}/>:null}</span>}</>;
  const shared={disabled:blocked(item),title:publicRibbonTitle(item),'data-command-id':item.id,'data-ribbon-command':item.id,type:'button' as const,'aria-label':item.label,onKeyDown:key,onMouseDown:(event:React.MouseEvent)=>event.preventDefault()};
  if(item.kind==='split'&&dropdown)return <div className={`office-ribbon-split ${item.size??'large'}`} key={item.id}>
   <button {...shared} disabled={blocked(item)||!!item.primaryDisabled&&!inspectUnavailable} className={`office-ribbon-command ${item.checked?'is-checked':''}`} aria-pressed={item.checked} onClick={event=>dispatch(item,event.currentTarget)}>{label}</button>
   <button {...shared} className="office-ribbon-dropdown" aria-label={`${item.label} options`} aria-haspopup={item.children?.length?'menu':'dialog'} aria-expanded={expanded} onClick={trigger}><ChevronDown size={12}/></button>
  </div>;
  return <button {...shared} key={item.id} className={`office-ribbon-command ${item.size??'large'} ${item.checked?'is-checked':''}`} role={item.kind==='check'?'checkbox':item.kind==='radio'?'radio':undefined} aria-checked={item.kind==='check'||item.kind==='radio'?!!item.checked:undefined} aria-pressed={item.kind==='check'||item.kind==='radio'?undefined:item.checked} aria-haspopup={item.children?.length?'menu':inspectUnavailable&&(dropdown||item.disabled&&item.inspectDisabled!==false)?'dialog':undefined} aria-expanded={dropdown?expanded:undefined} onClick={trigger}>{label}{dropdown&&<ChevronDown className="office-ribbon-chevron" size={12}/>}</button>;
 }
 return <>
  <div ref={ribbonRef} className="office-ribbon ribbon-body" data-office-ribbon="office-ribbon-catalogs" role="region" aria-label={ariaLabel}>
   {groups.map(group=><section className={`office-ribbon-group${group.id==='docs.home.font'?' docs-font-controls':''}`} key={group.id} aria-label={group.label} data-ribbon-group={group.id}>
    <div className="office-ribbon-items">{group.items.map(item=>control((group.id==='slides.home.group.drawing'&&item.id!=='slides.home.shape-effects'||group.id==='slides.home.group.editing'&&item.id!=='slides.home.find'||group.id==='docs.home.ai-formatting'&&item.id!=='docs.home.ai-formatting'||group.id==='docs.home.editing'||group.id==='docs.home.styles'&&!item.control||group.id==='docs.home.clipboard'&&['Cut','Copy'].includes(item.label)||group.id==='slides.home.group.clipboard'&&['Cut','Copy'].includes(item.label))?{...item,size:'small'}:item))}</div><span className="office-ribbon-group-label">{group.label}</span>{group.launcher&&<button type="button" className="office-ribbon-dialog-launcher" aria-label={group.launcher.label} title={publicRibbonTitle(group.launcher)} disabled={blocked(group.launcher)} data-ribbon-command={group.launcher.id} onMouseDown={event=>event.preventDefault()} onClick={event=>dispatch(group.launcher!,event.currentTarget)}><ArrowDownToLine size={10}/></button>}
   </section>)}
  </div>
  {pending&&createPortal(<div className="office-ribbon-pending-backdrop" onPointerDown={event=>{if(event.target===event.currentTarget)closePending()}}><div ref={pendingPanel} className="office-ribbon-pending-panel" role="dialog" aria-modal="true" aria-label={pending.label}><header><h2>{pending.label}</h2><button type="button" aria-label="Close feature panel" onClick={closePending}><X size={18}/></button></header>{renderPlaceholder?.(pending)}<footer>{renderFeatureFooter?.(pending,closeFeature)??<><button type="button" disabled>Apply</button><button type="button" onClick={closePending}>Close</button></>}</footer></div></div>,portalHost)}
  {menus.length>0&&createPortal(<>{menus.map((menu,level)=><div key={`${level}-${menu.ownerId}`} ref={node=>{menuRefs.current[level]=node;}} className={"office-ribbon-menu"+(menu.columns?" office-ribbon-gallery-menu":"")} data-ribbon-menu={menu.ownerId} style={menu.columns?{gridTemplateColumns:`repeat(${menu.columns},minmax(0,1fr))`}:undefined} role="menu" tabIndex={-1} aria-label={(menu.anchor.getAttribute('aria-label')??menu.anchor.textContent??'Ribbon').trim().replace(/(?: options)?$/,' options')} onKeyDown={event=>menuKey(event,level)}>
   {renderMenuHeader?.(menu.ownerId,(restoreFocus=true)=>close(restoreFocus))}
   {menu.items.map(item=><Fragment key={item.id}>{item.headingBefore&&<div className="office-ribbon-menu-heading" role="presentation">{item.headingBefore}</div>}<button type="button" role={item.kind==='check'?'menuitemcheckbox':item.kind==='radio'?'menuitemradio':'menuitem'} aria-label={item.label} aria-checked={item.kind==='check'||item.kind==='radio'?!!item.checked:undefined} tabIndex={-1} data-command-id={item.id} data-ribbon-command={item.id} data-separator-before={item.separatorBefore||undefined} disabled={blocked(item)} title={publicRibbonTitle(item)} aria-haspopup={item.children?.length?'menu':inspectUnavailable&&(item.kind==='split'||item.disabled&&item.inspectDisabled!==false)?'dialog':undefined} aria-expanded={hasMenu(item)?menus[level+1]?.ownerId===item.id||pending?.id===item.id:undefined} onClick={event=>hasMenu(item)?open(item,event.currentTarget,level):dispatch(item,rootTrigger.current??event.currentTarget)}>
    {renderMenuItem?.(item)??<><RibbonIcon name={item.icon} size={17}/><span>{item.label}</span></>}{(item.kind==='check'||item.kind==='radio')&&item.checked&&<Check size={14}/>} {hasMenu(item)&&<ChevronRight size={14}/>}
   </button></Fragment>)}
  </div>)}</>,portalHost)}
 </>;
}
