import {useEffect,useRef,useState} from 'react';
import type {TextContent} from 'pdfjs-dist/types/src/display/api';
import type {PageViewport} from 'pdfjs-dist/types/src/display/page_viewport';
import './pdf-text-selection.css';
/** Uses the installed PDF.js text-layout engine; this is not OCR or editable document content. */
export function PdfSelectableText({content,viewport}:{content:TextContent;viewport:PageViewport}){
 const host=useRef<HTMLDivElement>(null),[error,setError]=useState(''),[ready,setReady]=useState(false);
 useEffect(()=>{
  const target=host.current!;let valid=true,layer:import('pdfjs-dist').TextLayer|undefined;target.replaceChildren();setError('');setReady(false);
  void(async()=>{try{
   if(content.items.length>30_000)throw Error('This page has too many text runs for selectable text.');
   const {TextLayer}=await import('pdfjs-dist');if(!valid)return;
   target.style.setProperty('--total-scale-factor',String(viewport.scale*viewport.userUnit));
   layer=new TextLayer({textContentSource:content,container:target,viewport});await layer.render();
   if(valid)setReady(true);
  }catch(reason){if(valid)setError(reason instanceof Error?reason.message:'Selectable PDF text could not be prepared.')}})();
  return()=>{valid=false;const selection=window.getSelection();if(selection?.anchorNode&&target.contains(selection.anchorNode))selection.removeAllRanges();layer?.cancel();target.replaceChildren()};
 },[content,viewport]);
 return <><div ref={host} className="pdf-selectable-text" aria-label="Selectable PDF text" data-text-ready={ready}/>{error&&<p className="pdf-text-selection-status" role="alert">{error}</p>}</>;
}
