import {isSlideShapes,type SlideShape} from './slides-shapes.ts';
export type SlideShapeStylePatch=Partial<Pick<SlideShape,'fill'|'stroke'|'lineWidth'>>;
export function styleSlideShape(shapes:readonly SlideShape[],id:string,patch:SlideShapeStylePatch):SlideShape[]{
 if(!isSlideShapes([...shapes])||!patch||typeof patch!=='object'||Array.isArray(patch)||!Object.keys(patch).length||Object.keys(patch).some(key=>!['fill','stroke','lineWidth'].includes(key)))throw Error('Use supported shape fill, outline and width settings.');
 const current=shapes.find(shape=>shape.id===id);if(!current)throw Error('Select an existing shape to style it.');
 if(patch.fill!==undefined&&['line','arrow'].includes(current.type))throw Error('Lines and arrows use their outline color, not a fill.');
 const result=shapes.map(shape=>shape.id===id?{...shape,...patch}:{...shape});if(!isSlideShapes(result))throw Error('Shape styles exceed the supported color/outline bounds.');return result;
}
