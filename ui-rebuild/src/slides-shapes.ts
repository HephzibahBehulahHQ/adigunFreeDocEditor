export const slideShapeTypes=['rectangle','oval','line','arrow','roundedRectangle'] as const;
export type SlideShapeType=typeof slideShapeTypes[number];
export const slideShapeLabels:Record<SlideShapeType,string>={rectangle:'Rectangle',oval:'Oval',line:'Line',arrow:'Arrow',roundedRectangle:'Rounded Rectangle'};
export type SlideShape={id:string;type:SlideShapeType;x:number;y:number;width:number;height:number;fill:string;stroke:string;lineWidth:number;layer:'front'|'back'};
const keys=['id','type','x','y','width','height','fill','stroke','lineWidth','layer'];
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
export function isSlideShapes(value:unknown):value is SlideShape[]{
 return Array.isArray(value)&&value.length<=100&&new Set(value.map(s=>s?.id)).size===value.length&&value.every(s=>s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).length===keys.length&&Object.keys(s).every(k=>keys.includes(k))&&typeof s.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s.id)&&slideShapeTypes.includes(s.type)&&['x','y','width','height','lineWidth'].every(k=>finite(s[k]))&&s.x>=0&&s.x<=.99&&s.y>=0&&s.y<=.99&&s.width>=.01&&s.width<=1&&s.height>=.01&&s.height<=1&&s.x+s.width<=1.000001&&s.y+s.height<=1.000001&&typeof s.fill==='string'&&typeof s.stroke==='string'&&/^#[a-f\d]{6}$/i.test(s.fill)&&/^#[a-f\d]{6}$/i.test(s.stroke)&&s.lineWidth>=0&&s.lineWidth<=12&&(!['line','arrow'].includes(s.type)||s.lineWidth>=.25)&&['front','back'].includes(s.layer));
}
const round=(n:number)=>Math.round(n*100000)/100000;
export function transformSlideShape(shape:SlideShape,mode:'move'|'resize',dx:number,dy:number):SlideShape{
 if(!Number.isFinite(dx)||!Number.isFinite(dy))throw Error('Use finite shape coordinates.');
 if(dx===0&&dy===0)return {...shape};
 const next=mode==='move'?{...shape,x:dx===0?shape.x:Math.min(1-shape.width,round(Math.max(0,Math.min(1-shape.width,shape.x+dx)))),y:dy===0?shape.y:Math.min(1-shape.height,round(Math.max(0,Math.min(1-shape.height,shape.y+dy))))}:{...shape,width:dx===0?shape.width:Math.min(1-shape.x,round(Math.max(.01,Math.min(1-shape.x,shape.width+dx)))),height:dy===0?shape.height:Math.min(1-shape.y,round(Math.max(.01,Math.min(1-shape.y,shape.height+dy))))};
 if(!isSlideShapes([next]))throw Error('Shape geometry exceeds the slide bounds.');return next;
}
export function insertSlideShape(shapes:readonly SlideShape[],type:SlideShapeType,id=crypto.randomUUID()){
 if(!slideShapeTypes.includes(type)||!isSlideShapes([...shapes])||shapes.length>=100)throw Error('Use a supported shape and at most 100 shapes per slide.');
 const offset=(shapes.length%6)*.025,shape:SlideShape={id,type,x:.48+offset,y:.56+offset,width:.25,height:type==='line'||type==='arrow' ? .01 : .18,fill:'#4472c4',stroke:'#193658',lineWidth:1.5,layer:'front'};
 const result=[...shapes,shape];if(!isSlideShapes(result))throw Error('Use a unique valid shape identifier.');return {shapes:result,shape};
}
export function orderSlideShape(shapes:readonly SlideShape[],id:string,layer:'front'|'back'){
 const shape=shapes.find(s=>s.id===id);if(!shape)return [...shapes];const rest=shapes.filter(s=>s.id!==id),next={...shape,layer};return layer==='front'?[...rest,next]:[next,...rest];
}

export const slideShapeResizeHandles=['nw','n','ne','e','se','s','sw','w'] as const;
export type SlideShapeResizeHandle=typeof slideShapeResizeHandles[number];
export function resizeSlideShape(shape:SlideShape,handle:SlideShapeResizeHandle,dx:number,dy:number):SlideShape{
 if(!slideShapeResizeHandles.includes(handle)||!Number.isFinite(dx)||!Number.isFinite(dy))throw Error('Use a supported resize handle and finite coordinates.');
 const changeX=(handle.includes('w')||handle.includes('e'))&&dx!==0,changeY=(handle.includes('n')||handle.includes('s'))&&dy!==0;if(!changeX&&!changeY)return {...shape};
 let left=shape.x,top=shape.y,right=Math.min(1,shape.x+shape.width),bottom=Math.min(1,shape.y+shape.height);
 if(handle.includes('w'))left=Math.max(0,Math.min(right-.01,round(left+dx)));
 if(handle.includes('e'))right=Math.min(1,Math.max(left+.01,round(right+dx)));
 if(handle.includes('n'))top=Math.max(0,Math.min(bottom-.01,round(top+dy)));
 if(handle.includes('s'))bottom=Math.min(1,Math.max(top+.01,round(bottom+dy)));
 const next={...shape,x:changeX?left:shape.x,y:changeY?top:shape.y,width:changeX?Math.max(.01,right-left):shape.width,height:changeY?Math.max(.01,bottom-top):shape.height};
 if(!isSlideShapes([next]))throw Error('Resize exceeds supported slide bounds.');return next;
}
