import {FilePenLine} from 'lucide-react';
import {OfficeRibbon} from './OfficeRibbon';
import {pdfFormContextGroups} from './pdf-form-context-catalog';
import './pdf-form-context.css';
export type PdfFormEditingRibbonProps={onExit:()=>void;onPan?:()=>void;blocked?:boolean};
/** Root owns activation/context lifetime; this isolated UI has no PDF mutation contract. */
export function PdfFormEditingEntry({onActivate,disabled=false}:{onActivate:()=>void;disabled?:boolean}){return <button type="button" className="pdf-form-edit-entry" disabled={disabled} onClick={onActivate}><FilePenLine size={24}/><span>Edit Form</span></button>}
export function PdfFormEditingRibbon({onExit,onPan,blocked=false}:PdfFormEditingRibbonProps){
 const groups=pdfFormContextGroups.map(group=>({...group,items:group.items.map(item=>item.id==='pdf-form-pan'?{...item,disabled:!onPan||blocked}:item.id==='pdf-form-exit'?{...item,disabled:blocked}:item)}));
 return <div className="pdf-form-context" aria-label="Form Editing controls"><OfficeRibbon ariaLabel="PDF Form Editing ribbon" groups={groups} inspectUnavailable={!blocked} onCommand={id=>{if(blocked)return;if(id==='pdf-form-exit')onExit();else if(id==='pdf-form-pan')onPan?.()}} renderPlaceholder={item=>item.id==='pdf-form-font-color'?<div className="pdf-form-color-settings"><button type="button" disabled>Automatic</button><h3>Theme Colors</h3><h3>Standard Colors</h3><button type="button" disabled>Other Colors(M)...</button><button type="button" disabled>Eyedropper</button></div>:undefined}/></div>;
}
