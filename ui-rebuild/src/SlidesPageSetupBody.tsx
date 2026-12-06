import {useState} from 'react';
import {slideSizeChoices,slideOrientations,slidePageSetupChoice,slidePageSetupUnit} from './slides-page-setup-reference';
/** Local settings drafts only: there is intentionally no model or engine callback. */
export function SlidesPageSetupBody({commandId}:{commandId:string}){
 const[preset,setPreset]=useState(slidePageSetupChoice(commandId)),[width,setWidth]=useState(''),[height,setHeight]=useState(''),[start,setStart]=useState('1'),[paperWidth,setPaperWidth]=useState('21'),[paperHeight,setPaperHeight]=useState('29.7'),[orientation,setOrientation]=useState('Landscape'),[notesOrientation,setNotesOrientation]=useState('Portrait');
 function orientationGroup(label:string,value:string,set:(next:string)=>void){return <fieldset><legend>{label}</legend>{slideOrientations.map(choice=><label key={choice} className="slides-page-setup-radio"><input type="radio" name={'slides-page-setup-'+label} value={choice} checked={value===choice} onChange={()=>set(choice)}/>{choice}</label>)}</fieldset>}
 return <div className="slides-page-setup"><div className="slides-page-setup-columns"><div>
  <fieldset><legend>Slide size</legend><label>Slide size<select aria-label="Slide size" value={preset} onChange={event=>setPreset(event.target.value as typeof preset)}>{slideSizeChoices.map(choice=><option key={choice}>{choice}</option>)}</select></label>
  <label>Width ({slidePageSetupUnit})<input aria-label="Width" type="number" min="0" step="any" value={width} onChange={event=>setWidth(event.target.value)}/></label>
  <label>Height ({slidePageSetupUnit})<input aria-label="Height" type="number" min="0" step="any" value={height} onChange={event=>setHeight(event.target.value)}/></label>
  <label>Number slides from<input aria-label="Number slides from" type="number" min="1" step="1" value={start} onChange={event=>setStart(event.target.value)}/></label></fieldset>
  <fieldset><legend>Paper size</legend><label>Paper size<select aria-label="Paper size" disabled value="A4"><option>A4</option></select></label><label>Width ({slidePageSetupUnit})<input aria-label="Paper width" type="number" min="0" step="any" value={paperWidth} onChange={event=>setPaperWidth(event.target.value)}/></label><label>Height ({slidePageSetupUnit})<input aria-label="Paper height" type="number" min="0" step="any" value={paperHeight} onChange={event=>setPaperHeight(event.target.value)}/></label></fieldset>
 </div><fieldset><legend>Orientation</legend>{orientationGroup('Slides',orientation,setOrientation)}{orientationGroup('Notes, handouts and outline',notesOrientation,setNotesOrientation)}</fieldset></div><button disabled>Apply slide size</button></div>;
}
