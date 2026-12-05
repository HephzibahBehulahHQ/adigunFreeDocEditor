import type {Editor} from '@tiptap/core';
import type {Selection} from '@tiptap/pm/state';
import {inspectPng} from './tool-metadata.ts';
import {runDocsAction} from './docs-history.ts';

export type DocsPictureSnapshot=Readonly<{editor:Editor;doc:Editor['state']['doc'];selection:Selection}>;
const maxBytes=8*1024*1024;
/** Capture immutable editor document/selection identities before asynchronous file reading. */
export function captureDocsPicture(editor:Editor):DocsPictureSnapshot{
 if(editor.isDestroyed||!editor.isEditable)throw Error('Open an editable document before inserting a picture.');
 return Object.freeze({editor,doc:editor.state.doc,selection:editor.state.selection});
}
function requireCurrent(snapshot:DocsPictureSnapshot){
 const editor=snapshot.editor;
 if(editor.isDestroyed)throw Error('The picture destination was closed. Open the document and choose the picture again.');
 if(!editor.isEditable)throw Error('The picture destination is no longer editable.');
 if(editor.state.doc!==snapshot.doc||!editor.state.selection.eq(snapshot.selection))throw Error('The document or selection changed while the picture was loading. Choose the picture again.');
}
/** PNG structure, dimensions and every chunk CRC are checked before any editing/history transaction. */
export function insertDocsPicture(snapshot:DocsPictureSnapshot,src:string,alt:string):boolean{
 requireCurrent(snapshot);
 if(typeof src!=='string'||typeof alt!=='string')throw Error('Choose an embedded PNG image with a text description.');
 const match=/^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(src);
 if(!match||match[1].length>Math.ceil(maxBytes/3)*4||match[1].length%4!==0)throw Error('Choose an embedded PNG image up to 8 MiB.');
 try{
  const decoded=atob(match[1]);
  if(decoded.length>maxBytes||btoa(decoded)!==match[1])throw Error('Invalid PNG encoding.');
  inspectPng(Uint8Array.from(decoded,character=>character.charCodeAt(0)));
 }catch(error){throw Error('The PNG picture is invalid or unsupported: '+(error instanceof Error?error.message:'invalid image data.'));}
 requireCurrent(snapshot);
 const editor=snapshot.editor;
 if(!editor.can().setImage({src,alt}))throw Error('A picture cannot be inserted at the current selection.');
 return runDocsAction(editor,()=>editor.commands.setImage({src,alt}));
}
