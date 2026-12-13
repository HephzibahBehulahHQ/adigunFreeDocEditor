import type {Editor} from '@tiptap/core';
import type {Slide} from './model.ts';
import {loadSlidePictureFile,type SlidePictureFile} from './slides-picture-file.ts';
export type SlidePictureInsertionScope={identity:string|number;slides:readonly Slide[];index:number;revision:number;selected:string|undefined;editor:Editor|undefined};
export type SlidePictureInsertionBinding={capture:()=>SlidePictureInsertionScope|undefined;apply:(scope:SlidePictureInsertionScope,picture:SlidePictureFile)=>boolean;busy:(busy:boolean)=>void;rejected:(message:string)=>void};
export const slidePictureInsertionCommands=['slides.home.pictures.this-device','slides.insert.pictures.this-device'] as const;
export function sameSlidePictureScope(left:SlidePictureInsertionScope,right:SlidePictureInsertionScope){return left.identity===right.identity&&left.slides===right.slides&&left.index===right.index&&left.revision===right.revision&&left.selected===right.selected&&left.editor===right.editor}
type Task={scope:SlidePictureInsertionScope;abort:AbortController;valid:boolean;loading:boolean;dispose:()=>void};
/** One chooser/decode lifetime. Own busy is excluded only by the binding's access getter. */
export class SlidePictureInsertionController{
 private task:Task|undefined;
 private readonly binding:()=>SlidePictureInsertionBinding;private readonly load:typeof loadSlidePictureFile;
 constructor(binding:()=>SlidePictureInsertionBinding,load=loadSlidePictureFile){this.binding=binding;this.load=load}
 private current(task:Task){const latest=this.binding().capture();if(!task.valid||task.abort.signal.aborted||this.task!==task||!latest||!sameSlidePictureScope(task.scope,latest)){task.valid=false;task.abort.abort();return false}return true}
 choose(open:()=>void){if(this.task)return false;const binding=this.binding(),scope=binding.capture();if(!scope)return false;const task:Task={scope,abort:new AbortController(),valid:true,loading:false,dispose:()=>{}};this.task=task;const editor=scope.editor;if(editor&&!editor.isDestroyed){let doc=editor.state.doc,selection=editor.state.selection;const changed=()=>{if(editor.isDestroyed||editor.state.doc!==doc||!editor.state.selection.eq(selection)){task.valid=false;task.abort.abort()}else{doc=editor.state.doc;selection=editor.state.selection}};editor.on('transaction',changed);task.dispose=()=>editor.off('transaction',changed)}binding.busy(true);try{open();return true}catch(error){this.cancel();binding.rejected(error instanceof Error?error.message:'The picture chooser could not open.');return false}}
 recheck(){if(this.task&&!this.current(this.task))this.cancel()}
 cancel(){const task=this.task;if(!task)return;this.task=undefined;task.valid=false;task.abort.abort();task.dispose();this.binding().busy(false)}
 async accept(file:File){const task=this.task;if(!task||task.loading)return false;task.loading=true;try{if(!this.current(task))return false;const picture=await this.load(file,task.abort.signal,()=>this.current(task));if(!this.current(task))return false;return this.binding().apply(task.scope,picture)}catch(error){if(this.task===task&&task.valid&&!task.abort.signal.aborted)this.binding().rejected(error instanceof Error?error.message:'The picture could not be opened.');return false}finally{if(this.task===task)this.cancel()}}
}
