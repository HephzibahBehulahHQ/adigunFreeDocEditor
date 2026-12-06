import {useEffect,useState} from 'react';
import type {Editor} from '@tiptap/core';
import type {DocsPageLayout} from './docs-page-layout';
import {DocsRibbonPopover} from './DocsRibbonPopover';
const palette=[['White','#FFFFFF'],['Black','#000000'],['Pale Yellow','#FFF2CC'],['Light Blue','#DDEBF7'],['Light Green','#E2F0D9'],['Light Gray','#E7E6E6']] as const;
export function DocsPageColorControl({editor,layout,onChange}:{editor:Editor|undefined;layout:DocsPageLayout;onChange:(layout:DocsPageLayout)=>void}){
 const[color,setColor]=useState(layout.pageColor??'#FFFFFF'),[error,setError]=useState('');
 useEffect(()=>{setColor(layout.pageColor??'#FFFFFF');setError('')},[layout.pageColor]);
 function apply(value:string){if(!/^#[0-9a-f]{6}$/i.test(value)){setError('Enter a six-digit RGB color such as #DDEBF7.');return}onChange({...layout,margins:{...layout.margins},pageColor:value.toUpperCase()});setColor(value.toUpperCase());setError('')}
 return <DocsRibbonPopover label="Page Color" icon="PaintBucket" editor={editor?.isEditable?editor:undefined} size="large"><form className="docs-page-color-control" onSubmit={event=>{event.preventDefault();apply(color)}}><strong>Page Color</strong><div className="docs-page-color-palette">{palette.map(([name,value])=><button type="button" key={name} aria-label={'Page color '+name} aria-pressed={layout.pageColor?.toUpperCase()===value} title={name} style={{background:value}} onClick={()=>apply(value)}/>)}</div><button type="button" aria-pressed={!layout.pageColor} onClick={()=>{const {pageColor:_color,...plain}=layout;onChange(plain);setColor('#FFFFFF');setError('')}}>No Color</button><label>Choose color<input type="color" aria-label="Page color" value={/^#[0-9a-f]{6}$/i.test(color)?color:'#FFFFFF'} onChange={event=>setColor(event.target.value)}/></label><label>RGB color<input aria-label="Page color hex" value={color} maxLength={7} onChange={event=>{setColor(event.target.value);setError('')}}/></label>{error&&<p role="alert">{error}</p>}<button type="submit">Apply Page Color</button></form></DocsRibbonPopover>;
}
