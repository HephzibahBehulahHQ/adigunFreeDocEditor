import {useLayoutEffect,useState} from 'react';
import {GeometryField} from './SlideTextBoxLayer';
import type {PptxSceneImage} from './pptx-scene';
import type {SlidePicturePatch} from './slides-pictures';
export function SlidePictureProperties({picture,onChange,onDelete,onClose}:{picture:PptxSceneImage;onChange:(patch:SlidePicturePatch)=>boolean;onDelete:()=>void;onClose:()=>void}){
 const [alt,setAlt]=useState(picture.alt??'');useLayoutEffect(()=>setAlt(picture.alt??''),[picture.alt,picture.id]);function commit(){if(alt!==(picture.alt??'')&&!onChange({alt}))setAlt(picture.alt??'')}
 return <aside className="slide-text-box-properties" aria-label="Picture properties"><header><h2>Picture</h2><button aria-label="Close picture properties" onClick={onClose}>×</button></header>{(['x','y','width','height'] as const).map((key,index)=><GeometryField key={key} label={['Picture left (%)','Picture top (%)','Picture width (%)','Picture height (%)'][index]} value={picture[key]} onCommit={value=>onChange({[key]:value})}/>)}<label>Alternative Text<input aria-label="Picture alternative text" value={alt} maxLength={2048} onChange={event=>setAlt(event.target.value)} onBlur={commit} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();commit()}else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setAlt(picture.alt??'')}}}/></label><button onClick={onDelete}>Delete picture</button></aside>
}
