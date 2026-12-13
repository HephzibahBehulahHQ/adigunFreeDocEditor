import type {Editor} from '@tiptap/core';
export const slideFontFamilies=['Calibri','Arial','Times New Roman','Inter'] as const;
export type SlideFontPatch={family?:string;style?:string;size?:string;color?:string};
export type SlideFontValues=Record<keyof Required<SlideFontPatch>,string|null>;
export interface SlideFontSettingsBinding {identity:()=>unknown;apply:(editor:Editor,operation:()=>boolean)=>boolean}
export function readSlideFontValues(editor:Editor):SlideFontValues{
 const values={family:new Set<string>(),style:new Set<string>(),size:new Set<string>(),color:new Set<string>()};
 const {from,to}=editor.state.selection;
 editor.state.doc.nodesBetween(from,to,(node,pos)=>{if(!node.isText||pos>=to||pos+node.nodeSize<=from)return;const attrs=node.marks.find(mark=>mark.type.name==='textStyle')?.attrs??{};values.family.add(attrs.fontFamily??'Calibri');values.size.add((attrs.fontSize??'11pt').replace(/pt$/,''));values.color.add((attrs.color??'#000000').toUpperCase());values.style.add(node.marks.some(mark=>mark.type.name==='bold')?(node.marks.some(mark=>mark.type.name==='italic')?'Bold Italic':'Bold'):(node.marks.some(mark=>mark.type.name==='italic')?'Italic':'Regular'))});
 return Object.fromEntries(Object.entries(values).map(([key,set])=>[key,set.size===1?[...set][0]:null])) as SlideFontValues;
}
export function validSlideFontPatch(patch:SlideFontPatch){return Object.keys(patch).length>0&&Object.entries(patch).every(([key,value])=>typeof value==='string'&&(key==='family'?slideFontFamilies.includes(value as typeof slideFontFamilies[number]):key==='style'?['Regular','Bold','Italic','Bold Italic'].includes(value):key==='size'?/^\d+(?:\.\d{1,2})?$/.test(value)&&Number(value)>=1&&Number(value)<=400:key==='color'?/^#[a-f\d]{6}$/i.test(value):false))}
export function applySlideFontPatch(editor:Editor,patch:SlideFontPatch){
 if(editor.isDestroyed||!editor.isEditable||editor.state.selection.empty||!validSlideFontPatch(patch))return false;
 let chain=editor.chain();if(patch.family!==undefined)chain=chain.setFontFamily(patch.family);if(patch.size!==undefined)chain=chain.setFontSize(patch.size+'pt');if(patch.color!==undefined)chain=chain.setColor(patch.color);if(patch.style!==undefined){chain=patch.style.includes('Bold')?chain.setBold():chain.unsetBold();chain=patch.style.includes('Italic')?chain.setItalic():chain.unsetItalic()}return chain.run();
}
const revisions=new WeakMap<Editor,{value:number}>();
function revision(editor:Editor){let entry=revisions.get(editor);if(!entry){entry={value:0};revisions.set(editor,entry);const tracked=entry;editor.on('transaction',()=>{tracked.value++})}return entry.value}
export function captureSlideFontSettings(editor:Editor,binding:SlideFontSettingsBinding){const capturedRevision=revision(editor);const doc=editor.state.doc,{from,to}=editor.state.selection,identity=binding.identity();return {values:readSlideFontValues(editor),valid:(current:Editor|undefined,next:SlideFontSettingsBinding|undefined,busy=false)=>identity!==undefined&&identity!==null&&!busy&&revision(editor)===capturedRevision&&current===editor&&!editor.isDestroyed&&editor.isEditable&&from<to&&editor.state.doc===doc&&editor.state.selection.from===from&&editor.state.selection.to===to&&!!next&&Object.is(next.identity(),identity),editor}}
