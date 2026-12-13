import {isPptxSlideScene,type PptxSlideScene} from './pptx-scene.ts';
export const slideVerticalAlignments=['top','middle','bottom'] as const;
export type SlideVerticalAlignment=typeof slideVerticalAlignments[number];
export interface SlideVerticalAlignmentSnapshot {identity:string|number;scene:PptxSlideScene;objectId:string}
export interface SlideVerticalAlignmentBinding {
 capture:()=>SlideVerticalAlignmentSnapshot|undefined;
 apply:(snapshot:SlideVerticalAlignmentSnapshot,alignment:SlideVerticalAlignment)=>boolean;
 onRejected?:(message:string)=>void;
}
export const slideVerticalAlignmentCommands:Record<string,SlideVerticalAlignment>={'slides.home.align-text.top':'top','slides.home.align-text.middle':'middle','slides.home.align-text.bottom':'bottom'};
export function validSlideVerticalAlignmentSnapshot(snapshot:SlideVerticalAlignmentSnapshot|undefined):snapshot is SlideVerticalAlignmentSnapshot{return !!snapshot&&(typeof snapshot.identity==='string'?snapshot.identity.length>0:typeof snapshot.identity==='number'&&Number.isFinite(snapshot.identity))&&isPptxSlideScene(snapshot.scene)&&snapshot.scene.objects.some(object=>object.id===snapshot.objectId&&object.kind==='text')}
export function readSlideVerticalAlignment(snapshot:SlideVerticalAlignmentSnapshot){const object=snapshot.scene.objects.find(object=>object.id===snapshot.objectId);return object?.kind==='text'?object.verticalAlign??'top':undefined}
/** The primitive immutable plan changes exactly one existing text-box property. */
export function alignSlideTextBox(scene:PptxSlideScene,objectId:string,alignment:SlideVerticalAlignment):PptxSlideScene|undefined{
 if(!isPptxSlideScene(scene)||!slideVerticalAlignments.includes(alignment))throw Error('Choose a supported text-box alignment.');const object=scene.objects.find(object=>object.id===objectId);if(!object||object.kind!=='text')throw Error('Select an imported PowerPoint text box.');if((object.verticalAlign??'top')===alignment)return undefined;
 return {...scene,objects:scene.objects.map(current=>current===object?{...current,verticalAlign:alignment}:current)};
}
export function captureSlideVerticalAlignment(binding:SlideVerticalAlignmentBinding|undefined,busy=false){const snapshot=!busy?binding?.capture():undefined;return validSlideVerticalAlignmentSnapshot(snapshot)?snapshot:undefined}
export function isCurrentSlideVerticalAlignment(snapshot:SlideVerticalAlignmentSnapshot|undefined,binding:SlideVerticalAlignmentBinding|undefined,busy=false){const latest=captureSlideVerticalAlignment(binding,busy);return validSlideVerticalAlignmentSnapshot(snapshot)&&!!latest&&Object.is(snapshot.identity,latest.identity)&&snapshot.scene===latest.scene&&snapshot.objectId===latest.objectId}
export function applyCapturedSlideVerticalAlignment(snapshot:SlideVerticalAlignmentSnapshot|undefined,binding:SlideVerticalAlignmentBinding|undefined,alignment:SlideVerticalAlignment,busy=false){if(!slideVerticalAlignments.includes(alignment)||!isCurrentSlideVerticalAlignment(snapshot,binding,busy)){binding?.onRejected?.('The selected text box changed. Reopen Align Text.');return false}if(readSlideVerticalAlignment(snapshot!)===alignment)return false;try{const applied=binding!.apply(snapshot!,alignment);if(!applied)binding?.onRejected?.('Text-box alignment could not be applied.');return applied}catch(error){binding?.onRejected?.(error instanceof Error?error.message:'Text-box alignment could not be applied.');return false}}
