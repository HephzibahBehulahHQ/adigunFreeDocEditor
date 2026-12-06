import test from 'node:test';
import assert from 'node:assert/strict';
import {arrangeSlideShape,slideArrangeActions,slideArrangeCommand} from './slides-arrange.ts';
import {isSlideShapes,type SlideShape} from './slides-shapes.ts';
import {SlideHistory} from './slides-history.ts';
const shape=(id:string,layer:'front'|'back'='front'):SlideShape=>({id,type:'rectangle',x:.2,y:.3,width:.4,height:.2,fill:'#123456',stroke:'#abcdef',lineWidth:1,layer});
test('all six align commands preserve style/size/untouched axis and source immutability',()=>{
 const source=Object.freeze([Object.freeze(shape('target')),Object.freeze(shape('peer'))]);
 for(const [command,key,value] of [['align-left','x',0],['align-center','x',.3],['align-right','x',.6],['align-top','y',0],['align-middle','y',.4],['align-bottom','y',.8]] as const){const next=arrangeSlideShape(source,'target',command);assert.equal(next[0][key],value);assert.deepEqual(next[0],{...source[0],[key]:value});assert.deepEqual(next[1],source[1]);assert.ok(isSlideShapes(next))}
 assert.equal(source[0].x,.2);assert.equal(source[0].y,.3);
});
test('forward/backward preserve text layer and choose nearest peer; front/back cross text layer intentionally',()=>{
 const source=[shape('back','back'),shape('a'),shape('otherback','back'),shape('b'),shape('c')];
 assert.deepEqual(arrangeSlideShape(source,'a','bring-forward').map(s=>s.id),['back','b','otherback','a','c']);
 assert.deepEqual(arrangeSlideShape(source,'b','send-backward').map(s=>s.id),['back','b','otherback','a','c']);
 assert.deepEqual(arrangeSlideShape(source,'a','send-backward'),source);
 const front=arrangeSlideShape(source,'back','bring-to-front');assert.equal(front.at(-1)?.id,'back');assert.equal(front.at(-1)?.layer,'front');
 const back=arrangeSlideShape(source,'c','send-to-back');assert.equal(back[0].id,'c');assert.equal(back[0].layer,'back');assert.equal(source[0].layer,'back');
});
test('arrange refusals are nonmutating and discrete operations undo/redo as whole geometry/layer changes',()=>{
 const slide={title:'Real',subtitle:'Content',notes:'',theme:'Corporate Blue',shapes:[shape('a'),shape('b')]};const history=new SlideHistory([slide]);
 for(const action of ['align-right','send-to-back'] as const){history.commit();history.replace([{...slide,shapes:arrangeSlideShape(history.slides[0].shapes!,'a',action)}],0,'0:shape:a');history.commit()}
 assert.equal(history.undo()!.slides[0].shapes![0].id,'a');assert.equal(history.slides[0].shapes![0].x,.6);assert.equal(history.undo()!.slides[0].shapes![0].x,.2);assert.equal(history.redo()!.slides[0].shapes![0].x,.6);
 assert.throws(()=>arrangeSlideShape(slide.shapes,'missing','align-left'));assert.throws(()=>arrangeSlideShape(slide.shapes,'a','rotate' as never));assert.throws(()=>arrangeSlideShape([{...shape('a'),width:0}],'a','align-left'));
 for(const action of slideArrangeActions)assert.equal(slideArrangeCommand('slides.home.arrange.'+action),action);assert.equal(slideArrangeCommand('slides.home.arrange.group'),undefined);
});
