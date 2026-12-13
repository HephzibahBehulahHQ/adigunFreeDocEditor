import {readDocsFontStyle} from './docs-font-style.ts';
import type {Editor} from '@tiptap/core';
import DOMPurify from 'dompurify';

export const docPointSizes=[8,9,10,11,12,14,16,18,20,22,24,26,28,36,48,72];
export const docFontFamilies=['Calibri','Arial','Times New Roman','Inter'];
const legacyFontSizes=['x-small','small','medium','large','x-large','xx-large','xxx-large'];

/** Migrate HTML produced by the first native preview without stripping its fonts.
 * This is a supported-native HTML migration, not an Office-file converter. */
export function prepareDocsHtml(html:string){
 const template=document.createElement('template');
 template.innerHTML=DOMPurify.sanitize(html);
 for(const font of Array.from(template.content.querySelectorAll('font'))){
  const span=document.createElement('span');span.style.cssText=font.style.cssText;
  if(!span.style.fontFamily&&font.getAttribute('face'))span.style.fontFamily=font.getAttribute('face')!;
  if(!span.style.color&&font.getAttribute('color'))span.style.color=font.getAttribute('color')!;
  const raw=font.getAttribute('size')?.trim();
  if(!span.style.fontSize&&raw&&/^[+-]?\d+$/.test(raw)){
   const index=raw.startsWith('+')||raw.startsWith('-')?3+Number(raw):Number(raw);
   span.style.fontSize=legacyFontSizes[Math.max(1,Math.min(7,index))-1];
  }
  while(font.firstChild)span.appendChild(font.firstChild);
  font.replaceWith(span);
 }
 for(const element of Array.from(template.content.querySelectorAll<HTMLElement>('[align]'))){
  const align=element.getAttribute('align')?.toLowerCase();
  if(!element.style.textAlign&&align&&['left','right','center','justify'].includes(align))element.style.textAlign=align;
 }
 // contentEditable used DIV as a paragraph separator; preserve a simple block's
 // own alignment/typography when migrating it into the paragraph schema.
 for(const div of Array.from(template.content.querySelectorAll('div'))){
  if(div.hasAttribute('data-page-break')||div.querySelector('p,div,h1,h2,h3,h4,h5,h6,table,ul,ol,blockquote,pre'))continue;
  const paragraph=document.createElement('p');paragraph.style.cssText=div.style.cssText;
  if(div.classList.contains('lead'))paragraph.className='lead';
  while(div.firstChild)paragraph.appendChild(div.firstChild);
  div.replaceWith(paragraph);
 }
 return template.innerHTML;
}

export function fontSizePoints(value:string,fallback=11){
 const raw=value.trim().toLowerCase();
 let points:number;
 if(/^[\d.]+pt$/.test(raw))points=parseFloat(raw);
 else if(/^[\d.]+px$/.test(raw))points=parseFloat(raw)*.75;
 else if(raw in { 'x-small':1,small:1,medium:1,large:1,'x-large':1,'xx-large':1,'xxx-large':1 }){
  // Only a no-layout fallback. Real browser computed styles resolve these
  // standard HTML font keywords to the user's actual pixel sizes.
  points=({'x-small':7.5,small:9.75,medium:12,large:13.5,'x-large':18,'xx-large':24,'xxx-large':36} as Record<string,number>)[raw];
 }else return fallback;
 return Number.isFinite(points)&&points>0?Math.round(points*100)/100:fallback;
}
function primaryFont(family:string){
 const primary=family.split(',')[0].trim().replace(/^['"]|['"]$/g,'');
 return docFontFamilies.find(font=>font.toLowerCase()===primary.toLowerCase())??(primary||'Calibri');
}
const colorCache=new Map<string,string>();
function colorHex(color:string,fallback:string):string{
 if(/^#[a-f\d]{6}$/i.test(color))return color;
 if(/^#[a-f\d]{3}$/i.test(color))return '#'+color.slice(1).split('').map(v=>v+v).join('');
 const rgb=/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(color);
 if(rgb)return '#'+rgb.slice(1,4).map(n=>Math.max(0,Math.min(255,Number(n))).toString(16).padStart(2,'0')).join('');
 if(colorCache.has(color))return colorCache.get(color)!;
 if(!color||color==='transparent')return fallback;
 const probe=document.createElement('span');probe.style.color=color;if(!probe.style.color)return fallback;
 probe.hidden=true;document.body.appendChild(probe);const resolved=window.getComputedStyle(probe).color;probe.remove();
 if(resolved===color)return fallback;const hex=colorHex(resolved,fallback);colorCache.set(color,hex);return hex;
}
function formatAt(editor:Editor,position:number,marks:readonly {type:{name:string};attrs:Record<string,unknown>}[],side:1|-1){
 const node=editor.view.domAtPos(position,side).node;
 const element=node.nodeType===1?node as HTMLElement:node.parentElement??editor.view.dom;
 const css=window.getComputedStyle(element);
 const attrs=marks.find(mark=>mark.type.name==='textStyle')?.attrs??{};
 const highlight=marks.find(mark=>mark.type.name==='highlight')?.attrs??{};
 const block=editor.state.doc.resolve(position).parent.attrs;
 const declared=String(attrs.fontSize||block.fontSize||'');
 const resolved=css.fontSize||declared||'11pt';
 const points=/^[\d.]+(?:pt|px)$/.test(declared)?fontSizePoints(declared):fontSizePoints(resolved,fontSizePoints(declared));
 return {fontFamily:primaryFont(String(attrs.fontFamily||block.fontFamily||css.fontFamily||'Calibri')),fontSizePt:points,
  color:colorHex(String(attrs.color||block.color||''),colorHex(css.color,'#000000')),
  highlight:colorHex(String(highlight.color||attrs.backgroundColor||''),'#fff09b')};
}
export function readDocsFormat(editor:Editor){
 const {from,to,$from}=editor.state.selection;
 const cursorMarks=editor.state.storedMarks??$from.marks();
 const current=formatAt(editor,from,cursorMarks,-1);
 let fontFamily:string|null=current.fontFamily,fontSizePt:number|null=current.fontSizePt,color=current.color,highlight=current.highlight;
 if(from!==to){let first=true;
  editor.state.doc.nodesBetween(from,to,(node,position)=>{
   if(!node.isText)return;
   const run=formatAt(editor,Math.max(from,position),node.marks,1);
   if(first){fontFamily=run.fontFamily;fontSizePt=run.fontSizePt;color=run.color;highlight=run.highlight;first=false;return}
   if(fontFamily!==run.fontFamily)fontFamily=null;
   if(fontSizePt!==run.fontSizePt)fontSizePt=null;
  });
 }
 return {...current,fontFamily,fontSizePt,color,highlight,...readDocsFontStyle(editor)};
}
function stepFontSize(current:number,direction:1|-1){
 return direction===1?docPointSizes.find(size=>size>current)??Math.max(72,current):[...docPointSizes].reverse().find(size=>size<current)??Math.min(8,current);
}
export function changeDocsFontSize(editor:Editor,direction:1|-1){
 const {from,to,$from}=editor.state.selection;
 if(from===to){const current=formatAt(editor,from,editor.state.storedMarks??$from.marks(),-1).fontSizePt;return editor.commands.setFontSize(stepFontSize(current,direction)+'pt')}
 const tr=editor.state.tr;let changed=false;
 editor.state.doc.nodesBetween(from,to,(node,position)=>{
  if(!node.isText)return;
  const start=Math.max(from,position),end=Math.min(to,position+node.nodeSize);
  const current=formatAt(editor,start,node.marks,1).fontSizePt;
  const attrs=node.marks.find(mark=>mark.type.name==='textStyle')?.attrs??{};
  tr.addMark(start,end,editor.schema.marks.textStyle.create({...attrs,fontSize:stepFontSize(current,direction)+'pt'}));changed=true;
 });
 if(changed)editor.view.dispatch(tr);return changed;
}
