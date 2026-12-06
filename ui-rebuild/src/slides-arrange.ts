import {isSlideShapes,orderSlideShape,type SlideShape} from './slides-shapes.ts';
export const slideArrangeActions=['bring-to-front','send-to-back','bring-forward','send-backward','align-left','align-center','align-right','align-top','align-middle','align-bottom'] as const;
export type SlideArrangeAction=typeof slideArrangeActions[number];
/** Alignment is relative to the slide; forward/backward move within the current text layer. */
export function arrangeSlideShape(shapes:readonly SlideShape[],id:string,action:SlideArrangeAction):SlideShape[]{
 if(!isSlideShapes([...shapes])||!slideArrangeActions.includes(action))throw Error('Use valid shapes and a supported Arrange command.');
 const index=shapes.findIndex(shape=>shape.id===id);if(index<0)throw Error('Select an existing shape before arranging it.');
 const result=shapes.map(shape=>({...shape})),shape=result[index];
 if(action==='bring-to-front'||action==='send-to-back')return orderSlideShape(result,id,action==='bring-to-front'?'front':'back');
 if(action==='bring-forward'||action==='send-backward'){
  const step=action==='bring-forward'?1:-1;let peer=index+step;while(peer>=0&&peer<result.length&&result[peer].layer!==shape.layer)peer+=step;
  if(peer>=0&&peer<result.length)[result[index],result[peer]]=[result[peer],result[index]];
 }else{
  if(action==='align-left')shape.x=0;if(action==='align-center')shape.x=(1-shape.width)/2;if(action==='align-right')shape.x=1-shape.width;
  if(action==='align-top')shape.y=0;if(action==='align-middle')shape.y=(1-shape.height)/2;if(action==='align-bottom')shape.y=1-shape.height;
 }
 if(!isSlideShapes(result))throw Error('Arrange would exceed supported slide geometry.');return result;
}
export function slideArrangeCommand(id:string):SlideArrangeAction|undefined{
 const value=id.replace(/^slides\.home\.arrange\./,'');return id.startsWith('slides.home.arrange.')&&(slideArrangeActions as readonly string[]).includes(value)?value as SlideArrangeAction:undefined;
}
