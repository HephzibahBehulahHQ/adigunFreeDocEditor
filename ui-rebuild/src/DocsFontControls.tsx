import {DocsCaseControl} from './DocsCaseControl';
import type {Editor} from '@tiptap/core';
import {Bold,Italic,Underline,Strikethrough,Highlighter} from 'lucide-react';
import {docFontFamilies,docPointSizes,readDocsFormat} from './docs-format.ts';

export function DocsFontControls({editor,onAction,caseControl=true}:{editor:Editor|undefined;caseControl?:boolean;onAction:(command:string,value?:string)=>void}){
 const selection=editor?readDocsFormat(editor):{fontFamily:'Calibri',fontSizePt:11,color:'#000000',highlight:'#fff09b'};
 const family=selection.fontFamily??'',pointSize=selection.fontSizePt===null?'':selection.fontSizePt+'pt';
 const active=(command:string)=>command==='bold'&&'bold' in selection?selection.bold===true:command==='italic'&&'italic' in selection?selection.italic===true:editor?.isActive(command==='strikeThrough'?'strike':command)??false;
 const actions=[['bold',Bold],['italic',Italic],['underline',Underline],['strikeThrough',Strikethrough]] as const;
 return <div className="ribbon-group font docs-font-controls" data-font-controls="docs-native-formatting">
  <div className="font-top">
   <select aria-label="Font family" disabled={!editor} value={family} onChange={e=>onAction('fontName',e.target.value)}>
    {!family&&<option value="" aria-label="Mixed font families"/>}
    {family&&!docFontFamilies.includes(family)&&<option value={family}>{family}</option>}
    {docFontFamilies.map(font=><option key={font}>{font}</option>)}
   </select>
   <select aria-label="Font size" disabled={!editor} value={pointSize} onChange={e=>onAction('fontSize',e.target.value)}>
    {!pointSize&&<option value="" aria-label="Mixed font sizes"/>}
    {selection.fontSizePt!==null&&!docPointSizes.includes(selection.fontSizePt)&&<option value={pointSize}>{selection.fontSizePt}</option>}
    {docPointSizes.map(size=><option key={size} value={size+'pt'}>{size}</option>)}
   </select>
   <button className="icon-btn font-grow" aria-label="Grow Font" title="Grow Font" disabled={!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>onAction('growFont')}><span>A↑</span></button>
   <button className="icon-btn font-shrink" aria-label="Shrink Font" title="Shrink Font" disabled={!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>onAction('shrinkFont')}><span>A↓</span></button>
   {caseControl&&<DocsCaseControl editor={editor}/>}
  </div>
  <div className="format-row">
   {actions.map(([command,Icon])=><button key={command} aria-label={command} title={command} aria-pressed={active(command)} disabled={!editor} className={'icon-btn '+(active(command)?'active':'')} onMouseDown={e=>e.preventDefault()} onClick={()=>onAction(command)}><Icon size={14} strokeWidth={1.6}/></button>)}
   <button className="icon-btn" aria-label="Subscript" title="Subscript" disabled={!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>onAction('subscript')}>x₂</button>
   <button className="icon-btn" aria-label="Superscript" title="Superscript" disabled={!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>onAction('superscript')}>x²</button>
   <button className="icon-btn" aria-label="Clear Formatting" title="Clear Formatting" disabled={!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>onAction('clearFormatting')}>A×</button>
   <label title="Text highlight" className="color-input"><Highlighter size={15}/><input aria-label="Text highlight color" type="color" disabled={!editor} value={selection.highlight} onChange={e=>onAction('hiliteColor',e.target.value)}/></label>
   <label title="Text color" className="color-input"><b>A</b><input aria-label="Text color" type="color" disabled={!editor} value={selection.color} onChange={e=>onAction('foreColor',e.target.value)}/></label>
  </div>
  <small>Font</small>
 </div>;
}
