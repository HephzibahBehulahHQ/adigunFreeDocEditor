import {PdfEncryptionOptions} from './PdfEncryptionOptions';
import {PdfFormEditingEntry} from './PdfFormEditingRibbon';
import {PdfStampOptions} from './PdfStampOptions';
import {PdfLinkOptions} from './PdfLinkOptions';
import {pdfViewZoom} from './pdf-view-profile';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {OfficeRibbon,type OfficeRibbonItem} from './OfficeRibbon';
import {pdfRibbonTabs} from './pdf-ribbon-catalog';
import type {PdfViewState} from './PdfSourceViewer';
import {decodePdfSource,encodePdfSource,type PdfSource} from './pdf-source';
import {editPdfPage,type PdfPageEdit} from './pdf-page-edit';
import './pdf-ribbon.css';
import type {PdfTextMarkupCommand} from './pdf-text-markup';
import type {PdfAreaTool} from './pdf-area-annotation';
export type PdfRibbonProps={
 tab:string;view:PdfViewState;source?:PdfSource;
 onView:(patch:Partial<PdfViewState>)=>void;onOpen:()=>void;onDownload:()=>void;
 onPageTool:(id:'merge'|'split',mode?:'extract'|'split')=>void;
 onReplaceSource?:(source:PdfSource,page:number)=>void;
 onBusyChange?:(busy:boolean)=>void;
 onFormEditing?:()=>void;
 onPrepareTextMarkup?:()=>boolean;onTextMarkup?:(command:PdfTextMarkupCommand,prepared?:boolean)=>boolean;
 areaTool?:PdfAreaTool|null;onAreaTool?:(tool:PdfAreaTool|null)=>void;blocked?:boolean;
};
type PdfEditOperation={released:boolean;notify?:PdfRibbonProps['onBusyChange']};
function releasePdfEdit(operation:PdfEditOperation){if(operation.released)return;operation.released=true;operation.notify?.(false)}
function pdfStage(){return document.querySelector<HTMLElement>('.pdf-source-stage')}
function pageCanvas(){return pdfStage()?.querySelector<HTMLCanvasElement>('.pdf-source-paper canvas:not([hidden])')}
export function PdfRibbon({tab,view,source,onView,onOpen,onDownload,onPageTool,onReplaceSource,onBusyChange,onFormEditing,onPrepareTextMarkup,onTextMarkup,areaTool,onAreaTool,blocked=false}:PdfRibbonProps){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[hand,setHand]=useState(false),alive=useRef(false),operation=useRef<PdfEditOperation|null>(null),sourceRef=useRef(source),replaceSourceRef=useRef(onReplaceSource);sourceRef.current=source;replaceSourceRef.current=onReplaceSource;
 // Invalidate queued completions before passive effects during tab changes/collapse.
 useLayoutEffect(()=>{alive.current=true;return()=>{alive.current=false;const pending=operation.current;operation.current=null;if(pending)releasePdfEdit(pending)}},[]);
 useEffect(()=>{setHand(false);setError('')},[source?.data]);
 useEffect(()=>{
  const stage=pdfStage();if(!hand||!stage)return;
  const viewport=stage;
  let drag:{x:number;y:number;left:number;top:number;pointer:number}|undefined;
  const down=(event:PointerEvent)=>{if(event.button!==0||!(event.target instanceof Element)||!event.target.closest('.pdf-source-paper'))return;event.preventDefault();drag={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,pointer:event.pointerId};stage.setPointerCapture(event.pointerId)};
  const move=(event:PointerEvent)=>{if(!drag||drag.pointer!==event.pointerId)return;viewport.scrollLeft=drag.left+drag.x-event.clientX;viewport.scrollTop=drag.top+drag.y-event.clientY};
  const stop=()=>{if(drag&&stage.hasPointerCapture(drag.pointer))stage.releasePointerCapture(drag.pointer);drag=undefined};
  stage.classList.add('pdf-hand-mode');stage.addEventListener('pointerdown',down);stage.addEventListener('pointermove',move);stage.addEventListener('pointerup',stop);stage.addEventListener('pointercancel',stop);stage.addEventListener('lostpointercapture',stop);window.addEventListener('blur',stop);
  return()=>{stop();stage.classList.remove('pdf-hand-mode');stage.removeEventListener('pointerdown',down);stage.removeEventListener('pointermove',move);stage.removeEventListener('pointerup',stop);stage.removeEventListener('pointercancel',stop);stage.removeEventListener('lostpointercapture',stop);window.removeEventListener('blur',stop)};
 },[hand,source?.data]);
 function fit(mode:'width'|'page'){
  const canvas=pageCanvas(),stage=pdfStage();if(!canvas||!stage){setError('Wait until the current PDF page finishes rendering.');return}
  const scrollport=stage;
  const availableWidth=Math.max(1,stage.clientWidth-48);
  const availableHeight=Math.max(1,scrollport.clientHeight-85);
  const width=Number.parseFloat(canvas.style.width),height=Number.parseFloat(canvas.style.height);
  if(!width||!height){setError('PDF page dimensions are not yet available.');return}
  const scale=mode==='width'?availableWidth/width:Math.min(availableWidth/width,availableHeight/height);
  onView({zoom:Math.min(pdfViewZoom.max,Math.max(pdfViewZoom.min,Math.round(view.zoom*scale)))});
 }
 async function screenshot(format:'png'|'jpeg'){
  const canvas=pageCanvas(),snapshot=source;if(!canvas||!snapshot){setError('Wait until the current PDF page finishes rendering.');return}
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/'+format,.92));
  if(!alive.current||sourceRef.current!==snapshot)return;
  if(!blob){setError('The browser could not export the rendered page image.');return}
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=snapshot.sourceName.replace(/\.pdf$/i,'')+'-page-'+view.page+'.'+(format==='jpeg'?'jpg':'png');link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function edit(edit:PdfPageEdit){
  if(!source||!onReplaceSource||operation.current||blocked)return;
  if(edit.type==='delete'&&!window.confirm('Delete page '+edit.page+' from this PDF project? Save or download the modified PDF to keep the change.'))return;
  const snapshot=source,pending:PdfEditOperation={released:false,notify:onBusyChange};operation.current=pending;setBusy(true);setError('');
  try{
   pending.notify?.(true);
   const result=await editPdfPage(decodePdfSource(snapshot),edit);
   if(alive.current&&operation.current===pending&&sourceRef.current===snapshot)replaceSourceRef.current?.(encodePdfSource(result.bytes,snapshot.sourceName,result.pageCount),result.page);
  }catch(reason){
   if(alive.current&&operation.current===pending&&sourceRef.current===snapshot)setError(reason instanceof Error?reason.message:'PDF page operation failed.');
  }finally{
   // Cleanup may already have released this operation; never notify a second time.
   if(operation.current===pending){operation.current=null;if(alive.current)setBusy(false)}
   releasePdfEdit(pending);
  }
 }
 function command(id:string){
  if(blocked)return;
  if(['pdf-underline','pdf-strikethrough','pdf-squiggly'].includes(id)){if(!onTextMarkup?.({kind:id==='pdf-underline'?'underline':id==='pdf-squiggly'?'squiggly':'strikeout',color:'Blue'}))setError('Use Select Text to select PDF text before applying this markup.');return}
  if(id==='pdf-select-text'&&onAreaTool){setHand(false);onAreaTool({kind:'select',color:areaTool?.color??'Yellow'});return}
  if(id.startsWith('pdf-highlight-')&&onAreaTool){const color=id.slice('pdf-highlight-'.length).replace(/^./,value=>value.toUpperCase()) as PdfAreaTool['color'];if(onTextMarkup?.({kind:'highlight',color},true)){onAreaTool({kind:'select',color});return;}setHand(false);onAreaTool({kind:'highlight',color});return}
  if(['pdf-sticky-note','pdf-add-comment'].includes(id)&&onAreaTool){setHand(false);onAreaTool({kind:'note',color:areaTool?.color??'Yellow'});return}
  if(['pdf-shape-rectangle','pdf-shape-oval'].includes(id)&&onAreaTool){setHand(false);onAreaTool({kind:id==='pdf-shape-oval'?'oval':'rectangle',color:areaTool?.color??'Blue'});return}
  setError('');switch(id){
   case 'pdf-open':onOpen();break;case 'pdf-download':onDownload();break;
   case 'pdf-hand':onAreaTool?.(null);setHand(previous=>!previous);break;
   case 'pdf-zoom-out':onView({zoom:Math.max(pdfViewZoom.min,view.zoom-pdfViewZoom.step)});break;
   case 'pdf-zoom-in':onView({zoom:Math.min(pdfViewZoom.max,view.zoom+pdfViewZoom.step)});break;
   case 'pdf-actual-size':onView({zoom:100});break;
   case 'pdf-fit-width':fit('width');break;case 'pdf-fit-page':fit('page');break;
   case 'pdf-rotate-left':onView({rotation:(view.rotation+270)%360});break;
   case 'pdf-rotate-right':onView({rotation:(view.rotation+90)%360});break;
   case 'pdf-single-page':onView({page:view.page});break;
   case 'pdf-thumbnails':onView({thumbnails:!view.thumbnails});break;
   case 'pdf-first':onView({page:1});break;case 'pdf-previous':onView({page:Math.max(1,view.page-1)});break;
   case 'pdf-next':onView({page:Math.min(source?.pageCount??1,view.page+1)});break;case 'pdf-last':onView({page:source?.pageCount??1});break;
   case 'pdf-merge':onPageTool('merge');break;case 'pdf-split':onPageTool('split','split');break;case 'pdf-extract':onPageTool('split','extract');break;
   case 'pdf-screenshot':case 'pdf-image-png':void screenshot('png');break;case 'pdf-image-jpeg':void screenshot('jpeg');break;
   case 'pdf-insert-blank':void edit({type:'insert-blank',page:view.page});break;
   case 'pdf-delete-page':void edit({type:'delete',page:view.page});break;
   case 'pdf-rotate-page-left':void edit({type:'rotate',page:view.page,degrees:270});break;
   case 'pdf-rotate-page-right':void edit({type:'rotate',page:view.page,degrees:90});break;
  }
 }
 function availability(item:OfficeRibbonItem):OfficeRibbonItem{
  const next={...item,children:item.children?.map(availability)};
  if(onTextMarkup&&['pdf-underline','pdf-strikethrough','pdf-squiggly'].includes(item.id)){next.disabled=false;next.disabledReason='Apply standard PDF markup to selected text.'}
  if(onAreaTool&&item.id==='pdf-select-text'){next.disabled=false;next.disabledReason='Select actual PDF text to copy; image-only pages have no selectable text.';next.kind='check';next.checked=areaTool?.kind==='select'}
  if(onAreaTool&&['pdf-sticky-note','pdf-add-comment'].includes(item.id)){next.disabled=false;next.disabledReason='Place a standard PDF sticky note and enter its comment text.';next.kind='check';next.checked=areaTool?.kind==='note'}
  if(onAreaTool&&(item.id.startsWith('pdf-highlight-')||['pdf-shape-rectangle','pdf-shape-oval'].includes(item.id))){next.disabled=false;next.disabledReason=item.id==='pdf-shape-oval'?'Drag a persistent oval annotation.':item.id==='pdf-shape-rectangle'?'Drag a persistent rectangle annotation.':'Drag an area highlight, not text selection.';next.kind='check';next.checked=item.id==='pdf-shape-oval'?areaTool?.kind==='oval':item.id==='pdf-shape-rectangle'?areaTool?.kind==='rectangle':!!areaTool&&['highlight','select'].includes(areaTool.kind)&&item.id==='pdf-highlight-'+areaTool.color.toLowerCase()}
  if(item.id==='pdf-hand'){next.kind='check';next.checked=hand}
  if(item.id==='pdf-thumbnails')next.checked=view.thumbnails;
  if(item.id==='pdf-single-page'){next.kind='check';next.checked=true}
  if(item.id.startsWith('pdf-fill-'))next.disabledReason='PDF form filling and signature placement require a genuine persistent form/signature engine; not implemented.';
  if(['pdf-premium-image-text','pdf-premium-ocr'].includes(item.id))next.disabledReason='A real OCR recognition engine is not implemented.';
  if(item.id==='pdf-premium-conversion')next.disabledReason='The requested output conversion engines are not implemented.';
  if(item.id.startsWith('pdf-ai-')||['pdf-premium-proofreading','pdf-premium-translate','pdf-premium-summary'].includes(item.id))next.disabledReason='Adigun AI requires a configured real AI service; no generated result is simulated.';
  if(['pdf-to-word','pdf-to-excel','pdf-to-ppt'].includes(item.id))next.disabledReason='A genuine layout-aware Office conversion engine is not implemented.';
  if(['pdf-encrypt','pdf-redact','pdf-signature-draw','pdf-signature-type'].includes(item.id))next.disabledReason='Secure PDF encryption, irreversible redaction and signature placement are not implemented.';
  // Disabled processing remains explicit without public implementation-status tooltips.
  if(next.disabled)next.disabledReason=undefined;
  if(item.id!=='pdf-open'&&!item.children&&!next.disabled&&(!source||busy||blocked)){next.disabled=true;next.disabledReason=busy||blocked?'PDF operation in progress.':'Open a PDF first.'}
  if(['pdf-insert-blank','pdf-delete-page','pdf-rotate-page-left','pdf-rotate-page-right'].includes(item.id)&&!onReplaceSource){next.disabled=true;next.disabledReason='PDF page editing is not connected to this workspace.'}
  if(item.id==='pdf-delete-page'&&source?.pageCount===1){next.disabled=true;next.disabledReason='A PDF must retain at least one page.'}
  if(item.id==='pdf-insert-blank'&&source?.pageCount===200){next.disabled=true;next.disabledReason='The 200-page limit has been reached.'}
  if(['pdf-first','pdf-previous'].includes(item.id)&&view.page===1)next.disabled=true;
  if(['pdf-next','pdf-last'].includes(item.id)&&view.page===(source?.pageCount??1))next.disabled=true;
  return next;
 }
 const groups=(pdfRibbonTabs.find(value=>value.id===tab)??pdfRibbonTabs[0]).groups.map(group=>({...group,items:group.items.map(availability)}));
 return <div onPointerDownCapture={event=>{if((event.target as Element).closest?.('[data-ribbon-command="pdf-highlight"]'))onPrepareTextMarkup?.()}} onKeyDownCapture={event=>{if(['ArrowDown','ArrowUp','Enter',' '].includes(event.key)&&(event.target as Element).closest?.('[data-ribbon-command="pdf-highlight"]'))onPrepareTextMarkup?.()}} className="pdf-complete-ribbon" data-pdf-page-edit="pdf-page-edit" aria-busy={busy}><OfficeRibbon inspectUnavailable={!busy&&!blocked} renderPlaceholder={item=>item.id==='pdf-encrypt'?<PdfEncryptionOptions scopeKey={source}/>:item.id==='pdf-link-add-edit'?<PdfLinkOptions/>:item.id==='pdf-stamp-custom-add'?<PdfStampOptions scopeKey={source}/>:undefined} ariaLabel={'PDF '+tab+' ribbon'} groups={groups} onCommand={command} renderControl={item=>item.control==='pdf-form-entry'?<PdfFormEditingEntry disabled={!source||busy||blocked||!onFormEditing} onActivate={()=>{if(source&&!busy&&!blocked)onFormEditing?.()}}/>:item.control==='pdf-zoom'?<label className="pdf-ribbon-zoom">Zoom<select aria-label="PDF zoom percentage" disabled={!source||busy} value={view.zoom} onChange={event=>onView({zoom:Number(event.target.value)})}>{![50,75,100,125,150,200].includes(view.zoom)&&<option value={view.zoom}>{view.zoom}%</option>}{[50,75,100,125,150,200].map(zoom=><option key={zoom} value={zoom}>{zoom}%</option>)}</select></label>:undefined}/>{busy&&<div role="status" className="pdf-ribbon-feedback">Updating PDF bytes…</div>}{error&&<p role="alert" className="pdf-ribbon-feedback">{error}</p>}</div>;
}
