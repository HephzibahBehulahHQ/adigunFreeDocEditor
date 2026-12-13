import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {createPptxRasterObjectUrl} from './pptx-raster-url';
export function PptxRasterImage({src,alt,onError,style}:{src:string;alt:string;onError?:()=>void;style?:CSSProperties}){
 const [resource,setResource]=useState<{source:string;url:string}>(),failure=useRef(onError);failure.current=onError;
 useLayoutEffect(()=>{let url:string;try{url=createPptxRasterObjectUrl(src)}catch{failure.current?.();return}setResource({source:src,url});return()=>URL.revokeObjectURL(url)},[src]);
 return <img src={resource?.source===src?resource.url:undefined} alt={alt} draggable={false} onError={()=>failure.current?.()} style={style}/>;
}
