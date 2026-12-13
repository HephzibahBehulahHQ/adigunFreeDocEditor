import {useLayoutEffect,useState,type MutableRefObject} from 'react';
import type {SlideTextBoxInsertionBinding,SlideTextBoxInsertionScope} from './slides-text-boxes';
export function SlideTextBoxInsertionCapture({binding,busy,holder}:{binding:SlideTextBoxInsertionBinding|undefined;busy:boolean;holder:MutableRefObject<SlideTextBoxInsertionScope|undefined>}){const [scope]=useState(()=>busy?undefined:binding?.capture());useLayoutEffect(()=>{holder.current=scope;return()=>{if(holder.current===scope)holder.current=undefined}},[scope,holder]);return null}
