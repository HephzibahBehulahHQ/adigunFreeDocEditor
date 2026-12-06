import type {Slide} from './model.ts';

/** Insert an empty editable slide after the active slide without changing its neighbors. */
export function insertEmptySlide(slides:readonly Slide[],selected:number):{slides:Slide[];index:number}{
 if(!Number.isInteger(selected)||selected<0||selected>=slides.length)throw Error('Select an existing slide before inserting.');
 const index=selected+1,slide:Slide={title:'',subtitle:'',notes:'',theme:slides[selected].theme,...(!slides[selected].pptxScene&&slides[selected].layout?{layout:slides[selected].layout}:{}),...(slides[selected].pptxScene?{pptxScene:{version:1,width:slides[selected].pptxScene.width,height:slides[selected].pptxScene.height,background:slides[selected].pptxScene.background,objects:[{id:'title',kind:'text',x:.1,y:.12,width:.8,height:.2,text:'',fontSize:32,color:'#000000'},{id:'body',kind:'text',x:.1,y:.38,width:.8,height:.45,text:'',fontSize:20,color:'#000000'}]}}:{})};
 return {slides:[...slides.slice(0,index),slide,...slides.slice(index)],index};
}
