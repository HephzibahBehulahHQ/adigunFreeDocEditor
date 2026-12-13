import {useLayoutEffect,useState,type MutableRefObject} from 'react';
import {captureSlideVerticalAlignment,type SlideVerticalAlignmentBinding,type SlideVerticalAlignmentSnapshot} from './slides-vertical-align';
export type SlideVerticalAlignmentMenu={open:boolean;snapshot?:SlideVerticalAlignmentSnapshot};
/** Capture once per native menu instance; rerenders must never retarget a held command. */
export function SlidesVerticalAlignmentCapture({binding,busy,holder}:{binding:SlideVerticalAlignmentBinding|undefined;busy:boolean;holder:MutableRefObject<SlideVerticalAlignmentMenu>}){
 const [captured]=useState(()=>captureSlideVerticalAlignment(binding,busy));
 useLayoutEffect(()=>{const menu={open:true,snapshot:captured};holder.current=menu;return()=>{if(holder.current===menu)holder.current={open:false}}},[captured,holder]);return null;
}
