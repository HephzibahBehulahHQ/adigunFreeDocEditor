import {validateSlideTextBoxDeck} from './slides-text-boxes.ts';
import type {Slide} from './model.ts';
import {isPptxScenes} from './pptx-scene.ts';

/** IDs are scoped to a slide; retain them, but never share mutable object data. */
export function duplicateSlide(slides:readonly Slide[],selected:number):{slides:Slide[];index:number}{
 if(!Number.isInteger(selected)||selected<0||selected>=slides.length)throw Error('Select an existing slide before duplicating.');
 if(slides.length>=200)throw Error('A presentation supports at most 200 slides.');
 const index=selected+1,copy=structuredClone(slides[selected]);
 const next=[...slides.slice(0,index),copy,...slides.slice(index)];
 const scenes=next.flatMap(slide=>slide.pptxScene?[slide.pptxScene]:[]);
 if(!validateSlideTextBoxDeck(next)||scenes.length&&!isPptxScenes(scenes))throw Error('Duplicating this slide exceeds the supported presentation content limits.');
 if(next.reduce((count,slide)=>count+(slide.shapes?.length??0),0)>2000)throw Error('Duplicating this slide exceeds the 2000 shape limit.');
 return {slides:next,index};
}
