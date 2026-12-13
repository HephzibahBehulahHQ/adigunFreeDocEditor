import {pdfFindSegments,type PdfFindPage,type PdfFindMatch} from './pdf-find';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {TextContent} from 'pdfjs-dist/types/src/display/api';
import type {PageViewport} from 'pdfjs-dist/types/src/display/page_viewport';
import './pdf-text-selection.css';
/** Uses the installed PDF.js text-layout engine; this is not OCR or editable document content. */
export function PdfSelectableText({content,viewport,findPage,findMatches=[],activeMatch}:{content:TextContent;viewport:PageViewport;findPage?:PdfFindPage;findMatches?:readonly PdfFindMatch[];activeMatch?:PdfFindMatch}){
 const[highlights,setHighlights]=useState<{left:number;top:number;width:number;height:number;active:boolean}[]>([]);
 const textDivs=useRef<HTMLElement[]>([]);
 const host=useRef<HTMLDivElement>(null),[error,setError]=useState(''),[ready,setReady]=useState(false);
 useEffect(()=>{
  const target=host.current!;let valid=true,layer:import('pdfjs-dist').TextLayer|undefined;target.replaceChildren();textDivs.current=[];setError('');setReady(false);
  void(async()=>{try{
   if(content.items.length>30_000)throw Error('This page has too many text runs for selectable text.');
   const {TextLayer}=await import('pdfjs-dist');if(!valid)return;
   target.style.setProperty('--total-scale-factor',String(viewport.scale*viewport.userUnit));
   layer=new TextLayer({textContentSource:content,container:target,viewport});await layer.render();
   if(valid){textDivs.current=layer.textDivs;setReady(true);}
  }catch(reason){if(valid)setError(reason instanceof Error?reason.message:'Selectable PDF text could not be prepared.')}})();
  return()=>{valid=false;const selection=window.getSelection();if(selection?.anchorNode&&target.contains(selection.anchorNode))selection.removeAllRanges();layer?.cancel();target.replaceChildren()};
 },[content,viewport]);
 useLayoutEffect(()=>{
  setHighlights([]);const target=host.current;if(!ready||!target||!findPage)return;
  const bounds=target.parentElement!.getBoundingClientRect(),rects:{left:number;top:number;width:number;height:number;active:boolean}[]=[];
  for(const match of findMatches){for(const segment of pdfFindSegments(findPage,match)){const div=textDivs.current[segment.index],node=div?.firstChild;if(!node||node.nodeType!==Node.TEXT_NODE||segment.end>(node.textContent?.length??0))continue;const range=document.createRange();range.setStart(node,segment.start);range.setEnd(node,segment.end);for(const rect of range.getClientRects()){if(rect.width>.1&&rect.height>.1)rects.push({left:rect.left-bounds.left,top:rect.top-bounds.top,width:rect.width,height:rect.height,active:match===activeMatch});}range.detach();}}
  setHighlights(rects);
 },[ready,content,viewport,findPage,findMatches,activeMatch]);
 return <><div ref={host} className="pdf-selectable-text" aria-label="Selectable PDF text" data-text-ready={ready}/>{highlights.map((rect,index)=><div key={index} aria-hidden="true" className="pdf-find-highlight" data-active={rect.active} style={{left:rect.left,top:rect.top,width:rect.width,height:rect.height}}/>)}{error&&<p className="pdf-text-selection-status" role="alert">{error}</p>}</>;
}
