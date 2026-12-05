import type {Slide} from './model.ts';

/** Insert an empty editable slide after the active slide without changing its neighbors. */
export function insertEmptySlide(slides:readonly Slide[],selected:number):{slides:Slide[];index:number}{
 if(!Number.isInteger(selected)||selected<0||selected>=slides.length)throw Error('Select an existing slide before inserting.');
 const index=selected+1,slide:Slide={title:'',subtitle:'',notes:'',theme:slides[selected].theme};
 return {slides:[...slides.slice(0,index),slide,...slides.slice(index)],index};
}
