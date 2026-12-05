// Bounded native Slides text profile. No HTML, URLs, embedded objects or arbitrary CSS.
export type SlideMark={type:'bold'|'italic'|'underline'|'strike'|'subscript'|'superscript'|'textStyle'|'highlight';attrs?:Record<string,string|null>};
export type SlideInline={type:'text';text:string;marks?:SlideMark[]}|{type:'hardBreak'};
export type SlideAlignment='left'|'center'|'right'|'justify';
export type SlideRich={type:'doc';content:{type:'paragraph';attrs?:{textAlign:SlideAlignment};content?:SlideInline[]}[]};
const simple=['bold','italic','underline','strike','subscript','superscript'];
const hex=(v:unknown)=>typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v);
export function isSlideRich(value:unknown):value is SlideRich{
 if(!value||typeof value!=='object')return false;
 const v=value as SlideRich;if(v.type!=='doc'||Object.keys(v).some(k=>!['type','content'].includes(k))||!Array.isArray(v.content)||!v.content.length||v.content.length>1024)return false;
 let nodes=0,chars=0;
 for(const p of v.content){
  if(!p||p.type!=='paragraph'||Object.keys(p).some(k=>!['type','content','attrs'].includes(k))||(p.content!==undefined&&!Array.isArray(p.content)))return false;
  if(p.attrs!==undefined&&(!p.attrs||typeof p.attrs!=='object'||Array.isArray(p.attrs)||Object.keys(p.attrs).length!==1||!['left','center','right','justify'].includes(p.attrs.textAlign)))return false;
  for(const n of p.content??[]){
   if(++nodes>8192||!n||typeof n!=='object')return false;
   if(n.type==='hardBreak'){if(Object.keys(n).length!==1)return false;continue}
   if(n.type!=='text'||typeof n.text!=='string'||!n.text.length||Object.keys(n).some(k=>!['type','text','marks'].includes(k)))return false;
   chars+=n.text.length;if(chars>32768)return false;
   if(n.marks===undefined)continue;
   if(!Array.isArray(n.marks)||n.marks.length>8||!n.marks.every(m=>m&&typeof m==='object')||new Set(n.marks.map(m=>m?.type)).size!==n.marks.length)return false;
   if(n.marks.some(m=>m.type==='subscript')&&n.marks.some(m=>m.type==='superscript'))return false;
   for(const m of n.marks){
    if(!m||typeof m!=='object'||Object.keys(m).some(k=>!['type','attrs'].includes(k)))return false;
    if(simple.includes(m.type)){if(m.attrs!==undefined)return false;continue}
    if(m.type==='highlight'&&(!m.attrs||Object.keys(m.attrs).length!==1))return false;
    if(!['textStyle','highlight'].includes(m.type)||!m.attrs||typeof m.attrs!=='object'||Array.isArray(m.attrs))return false;
    for(const [k,a] of Object.entries(m.attrs)){
     if(m.type==='highlight'){if(k!=='color'||!hex(a))return false;continue}
     if(!['fontFamily','fontSize','color'].includes(k))return false;
     if(a===null)continue;
     if(k==='fontFamily'&&!['Calibri','Arial','Times New Roman','Inter'].includes(a))return false;
     if(k==='fontSize'&&!(typeof a==='string'&&/^\d+(?:\.\d{1,2})?pt$/.test(a)&&parseFloat(a)>=1&&parseFloat(a)<=400))return false;
     if(k==='color'&&!hex(a))return false;
    }
   }
  }
 }
 return slideRichText(v).length<=32768;
}
export function slideRichText(value:SlideRich){return value.content.map(p=>(p.content??[]).map(n=>n.type==='text'?n.text:'\n').join('')).join('\n')}
export function plainSlideRich(text:string):SlideRich{return {type:'doc',content:text.split('\n').map(line=>({type:'paragraph',...(line?{content:[{type:'text' as const,text:line}]}:{})}))}}
