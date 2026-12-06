import type {Editor} from '@tiptap/core';
import {listDocsBookmarks,validDocsBookmarkName} from './docs-bookmarks.ts';
import {dispatchDocsAction} from './docs-history.ts';
/** Validates target schemes without inventing remote resolution or link-health checks. */
export function validDocsLinkAddress(value:string):boolean{
 if(typeof value!=='string'||value.length>8192||/[\x00-\x1f\x7f]/.test(value))return false;
 try{const parsed=new URL(value);return ['http:','https:'].includes(parsed.protocol)?/^https?:\/\//i.test(value)&&!!parsed.hostname:['mailto:','tel:'].includes(parsed.protocol)&&!!parsed.pathname.trim()}catch{return false}
}
export function insertDocsHyperlink(editor:Editor,href:string,label?:string):boolean{
 if(editor.isDestroyed||!editor.isEditable||typeof href!=='string'||(label!==undefined&&typeof label!=='string'))return false;
 let clean=href.trim(),internal=false;let targetPosition:number|undefined;
 if(clean.startsWith('#')){
  const name=clean.slice(1);if(!validDocsBookmarkName(name))return false;
  const target=listDocsBookmarks(editor).find(bookmark=>bookmark.name.toLowerCase()===name.toLowerCase());if(!target)return false;clean='#'+target.name;internal=true;targetPosition=target.position;
 }else if(!validDocsLinkAddress(clean))return false;
 const {from,to,empty}=editor.state.selection;
 if(label&&targetPosition!==undefined&&targetPosition>=from&&targetPosition<to)return false;
 const mark=editor.schema.marks.link.create({href:clean,target:internal?null:'_blank',rel:internal?null:'noopener noreferrer nofollow'}),tr=editor.state.tr;
 if(label||empty){const text=label||(internal?clean.slice(1):clean),marks=(editor.state.storedMarks??editor.state.selection.$from.marks()).filter(mark=>mark.type.name!=='link');tr.replaceSelectionWith(editor.schema.text(text,[...marks,mark]),false)}
 else tr.addMark(from,to,mark);
 if(tr.docChanged)dispatchDocsAction(editor,tr);return true;
}
