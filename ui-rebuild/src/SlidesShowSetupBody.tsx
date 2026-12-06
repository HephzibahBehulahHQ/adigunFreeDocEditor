import {useState} from 'react';
import {slideShowTypes,slideShowAdvanceChoices} from './slides-show-setup-reference';
/** Local settings drafts only: there is no playback, device or document callback. */
export function SlidesShowSetupBody(){
 const[draft,setDraft]=useState({type:'speaker',range:'all',from:'',to:'',loop:false,pen:'#000000',withoutAnimation:false,advance:'manual',presenter:false});
 const change=(patch:Partial<typeof draft>)=>setDraft(previous=>({...previous,...patch}));
 return <div className="slides-show-setup">
  <fieldset><legend>Show type</legend>
   <label className="slides-show-choice"><input type="radio" name="slides-show-type" checked={draft.type==='speaker'} onChange={()=>change({type:'speaker'})}/><span>{slideShowTypes[0]}</span></label>
   <label className="slides-show-choice"><input type="radio" name="slides-show-type" checked={draft.type==='kiosk'} onChange={()=>change({type:'kiosk'})}/><span>{slideShowTypes[1]}</span></label>
  </fieldset>
  <fieldset><legend>Show slides</legend>
   <label className="slides-show-choice"><input type="radio" name="slides-show-range" checked={draft.range==='all'} onChange={()=>change({range:'all'})}/><span>All</span></label>
   <div className="slides-show-range"><label className="slides-show-choice"><input type="radio" name="slides-show-range" checked={draft.range==='range'} onChange={()=>change({range:'range'})}/><span>From</span></label><input aria-label="From slide" type="number" min="1" step="1" disabled={draft.range!=='range'} value={draft.from} onChange={event=>change({from:event.target.value})}/><label htmlFor="slides-show-to">to</label><input id="slides-show-to" aria-label="To slide" type="number" min="1" step="1" disabled={draft.range!=='range'} value={draft.to} onChange={event=>change({to:event.target.value})}/></div>
   <label className="slides-show-choice"><input type="radio" name="slides-show-range" disabled/><span>Custom show</span></label><select aria-label="Custom show" disabled defaultValue=""><option value=""/></select>
  </fieldset>
  <fieldset><legend>Show options</legend>
   <label className="slides-show-choice"><input type="checkbox" checked={draft.loop} onChange={event=>change({loop:event.target.checked})}/><span>Loop continuously until 'Esc'</span></label>
   <label>Pen color<input aria-label="Pen color" type="color" value={draft.pen} onChange={event=>change({pen:event.target.value})}/></label>
   <label className="slides-show-choice"><input type="checkbox" checked={draft.withoutAnimation} onChange={event=>change({withoutAnimation:event.target.checked})}/><span>Show Without Animation</span></label>
  </fieldset>
  <fieldset><legend>Advance slides</legend>
   <label className="slides-show-choice"><input type="radio" name="slides-show-advance" checked={draft.advance==='manual'} onChange={()=>change({advance:'manual'})}/><span>{slideShowAdvanceChoices[0]}</span></label>
   <label className="slides-show-choice"><input type="radio" name="slides-show-advance" checked={draft.advance==='timings'} onChange={()=>change({advance:'timings'})}/><span>{slideShowAdvanceChoices[1]}</span></label>
  </fieldset>
  <fieldset className="slides-show-monitors"><legend>Multiple monitors</legend>
   <div className="slides-show-monitor-row"><label>Display slide show on<select aria-label="Display slide show on" disabled defaultValue=""><option value=""/></select></label><button disabled>Advanced Settings For Monitor</button></div>
   <label className="slides-show-choice"><input type="checkbox" checked={draft.presenter} onChange={event=>change({presenter:event.target.checked})}/><span>Show presenter view</span></label>
  </fieldset>
 </div>;
}
