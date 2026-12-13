import type {Editor} from '@tiptap/core';
import {Mark} from '@tiptap/pm/model';
import {TextSelection} from '@tiptap/pm/state';
import {dispatchDocsAction} from './docs-history.ts';
export const docsFontStyles=['Regular','Bold','Italic','Bold Italic'] as const;
export type DocsFontStyle=typeof docsFontStyles[number];
export function isDocsFontStyle(value:unknown):value is DocsFontStyle{return typeof value==='string'&&docsFontStyles.some(style=>style===value)}
export function docsStyleEmphasis(style:DocsFontStyle){return {bold:style==='Bold'||style==='Bold Italic',italic:style==='Italic'||style==='Bold Italic'}}
type RunStyle={weight:string;slant:string;bold:boolean|null;italic:boolean|null;fontStyle:DocsFontStyle|null;fontStyleHint?:string};
function inheritedWeight(editor:Editor,position:number){const parent=editor.state.doc.resolve(position).parent,style=parent.attrs.docStyle;if(style==='Title'||style==='Heading 1')return '700';if(style==='Heading 2'||style==='Heading 3')return '650';if(parent.type.name==='heading')return parent.attrs.level===1?'700':parent.attrs.level===2?'650':'700';return '400'}
/** Read actual inherited typography. Stored marks describe text about to be typed,
 * so their explicit overrides take precedence over the current caret DOM. */
export function readDocsRunStyle(editor:Editor,position:number,marks:readonly Mark[],side:1|-1,stored=false):RunStyle{
 const dom=editor.view.domAtPos(position,side).node,element=dom.nodeType===1?dom as HTMLElement:dom.parentElement??editor.view.dom,css=window.getComputedStyle(element),attrs=marks.find(mark=>mark.type.name==='textStyle')?.attrs??{};
 const hasBold=marks.some(mark=>mark.type.name==='bold'),hasItalic=marks.some(mark=>mark.type.name==='italic');
 const cssWeight=css.fontWeight==='normal'?'400':css.fontWeight==='bold'?'700':css.fontWeight;
 const fallbackWeight=attrs.fontWeight??(hasBold?'700':inheritedWeight(editor,position));
 const weight=stored?String(attrs.fontWeight??(hasBold?'700':cssWeight||fallbackWeight)):cssWeight&&/^\d+$/.test(cssWeight)?cssWeight:String(fallbackWeight);
 const slant=stored?String(attrs.fontStyle??(hasItalic?'italic':css.fontStyle||'normal')):css.fontStyle||String(attrs.fontStyle??(hasItalic?'italic':'normal'));
 const bold=/^\d+$/.test(weight)?Number(weight)>=600:null,italic=slant==='normal'?false:slant==='italic'||slant.startsWith('oblique')?true:null;
 const fontStyle:DocsFontStyle|null=weight==='400'&&slant==='normal'?'Regular':weight==='700'&&slant==='normal'?'Bold':weight==='400'&&slant==='italic'?'Italic':weight==='700'&&slant==='italic'?'Bold Italic':null;
 return {weight,slant,bold,italic,fontStyle,...(!fontStyle?{fontStyleHint:'Current: weight '+weight+', '+slant}:{})};
}
export function readDocsFontStyle(editor:Editor){
 const {from,to,$from}=editor.state.selection,stored=editor.state.storedMarks,current=readDocsRunStyle(editor,from,stored??$from.marks(),-1,!!stored);
 let value={...current},first=true;
 if(from!==to)editor.state.doc.nodesBetween(from,to,(node,position)=>{
  if(!node.isText)return;const run=readDocsRunStyle(editor,Math.max(from,position),node.marks,1);
  if(first){value={...run};first=false;return}
  if(value.bold!==run.bold)value.bold=null;if(value.italic!==run.italic)value.italic=null;
  if(value.weight!==run.weight||value.slant!==run.slant){value.fontStyle=null;value.fontStyleHint='Mixed font styles';value.weight='mixed';value.slant='mixed'}
 });return value;
}
/** Normalize only the requested channels. Other marks/attributes are retained. */
export function docsEmphasisMarks(editor:Editor,marks:readonly Mark[],change:{bold?:boolean;italic?:boolean}):readonly Mark[]{
 const textStyle=editor.schema.marks.textStyle,attrs={...(marks.find(mark=>mark.type===textStyle)?.attrs??{})};
 if(change.bold!==undefined)attrs.fontWeight=change.bold?'700':'400';
 if(change.italic!==undefined)attrs.fontStyle=change.italic?'italic':'normal';
 const next=marks.filter(mark=>mark.type!==textStyle&&(change.bold===undefined||mark.type.name!=='bold')&&(change.italic===undefined||mark.type.name!=='italic'));
 next.push(textStyle.create(attrs));if(change.bold)next.push(editor.schema.marks.bold.create());if(change.italic)next.push(editor.schema.marks.italic.create());return Mark.setFrom(next);
}
export function canUseDocsEmphasis(editor:Editor,marks:readonly Mark[],parent:Editor['state']['doc']){
 return marks.every(mark=>parent.type.allowsMarkType(mark.type)&&!marks.some(other=>other!==mark&&(other.type.excludes(mark.type)||mark.type.excludes(other.type))));
}
/** Toolbar and keyboard share these transitions, including inherited headings. */
export function toggleDocsEmphasis(editor:Editor,channel:'bold'|'italic'):boolean{
 if(editor.isDestroyed||!editor.isEditable||!(editor.state.selection instanceof TextSelection))return false;
 const enabled=readDocsFontStyle(editor)[channel]!==true,{from,to,$from}=editor.state.selection,tr=editor.state.tr;
 if(from===to){const marks=docsEmphasisMarks(editor,editor.state.storedMarks??$from.marks(),{[channel]:enabled});if(!canUseDocsEmphasis(editor,marks,$from.parent))return false;tr.setStoredMarks(marks);dispatchDocsAction(editor,tr);return Mark.sameSet(editor.state.storedMarks??[],marks)}
 let selected=0,valid=true;
 editor.state.doc.nodesBetween(from,to,(node,position,parent)=>{
  if(!node.isText)return;selected++;const marks=docsEmphasisMarks(editor,node.marks,{[channel]:enabled});if(!parent||!canUseDocsEmphasis(editor,marks,parent)){valid=false;return}
  const start=Math.max(from,position),end=Math.min(to,position+node.nodeSize);
  for(const type of [editor.schema.marks.textStyle,editor.schema.marks[channel]])tr.removeMark(start,end,type);
  for(const mark of marks)if(mark.type===editor.schema.marks.textStyle||mark.type.name===channel)tr.addMark(start,end,mark);
 });
 if(!selected||!valid||tr.doc.eq(editor.state.doc))return false;dispatchDocsAction(editor,tr);return editor.state.doc.eq(tr.doc);
}
