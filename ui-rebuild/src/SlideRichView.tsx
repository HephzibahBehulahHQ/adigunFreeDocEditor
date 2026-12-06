import type {CSSProperties} from 'react';
import type {SlideRich} from './slides-rich';
export function SlideRichView({rich,text}:{rich?:SlideRich;text:string}){
 if(!rich)return <>{text}</>;
 return <>{rich.content.map((p,i)=><span className="slide-rich-paragraph" style={{display:'block',textAlign:p.attrs?.textAlign??'inherit',minHeight:'1em'}} key={i}>{(p.content??[]).map((n,j)=>{
  if(n.type==='hardBreak')return <br key={j}/>;
  const marks=n.marks??[],has=(type:string)=>marks.some(m=>m.type===type),attrs=marks.find(m=>m.type==='textStyle')?.attrs??{};
  const style:CSSProperties={fontFamily:attrs.fontFamily??undefined,fontSize:attrs.fontSize??undefined,color:attrs.color??undefined,backgroundColor:marks.find(m=>m.type==='highlight')?.attrs?.color??undefined,fontWeight:has('bold')?'bold':'normal',fontStyle:has('italic')?'italic':undefined,textDecoration:[has('underline')?'underline':'',has('strike')?'line-through':''].filter(Boolean).join(' ')||undefined};
  const Tag=has('subscript')?'sub':has('superscript')?'sup':'span';return <Tag key={j} style={style}>{n.text}</Tag>;
 })}</span>)}</>;
}
