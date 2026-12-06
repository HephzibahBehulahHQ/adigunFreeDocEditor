import {Node,mergeAttributes,type Editor} from '@tiptap/core';
import {Plugin,TextSelection} from '@tiptap/pm/state';
import {dispatchDocsAction} from './docs-history.ts';
export const bookmarkNamePattern=/^[A-Za-z][A-Za-z0-9_]{0,39}$/;
export const validDocsBookmarkName=(value:unknown):value is string=>typeof value==='string'&&bookmarkNamePattern.test(value);
export type DocsBookmark={name:string;position:number};
export function listDocsBookmarks(editor:Editor):DocsBookmark[]{
 const result:DocsBookmark[]=[],names=new Set<string>();
 editor.state.doc.descendants((node,position)=>{if(node.type.name!=='docsBookmark')return;const name=node.attrs.name;if(!validDocsBookmarkName(name)||names.has(name.toLowerCase()))throw Error('Document contains invalid or duplicate bookmark names.');names.add(name.toLowerCase());result.push({name,position})});
 if(result.length>1000)throw Error('A document supports at most 1,000 bookmarks.');return result;
}
function editable(editor:Editor){if(editor.isDestroyed||!editor.isEditable)throw Error('Open an editable document first.')}
function target(editor:Editor,name:string){if(!validDocsBookmarkName(name))throw Error('Use a letter followed by up to 39 letters, numbers or underscores.');const bookmark=listDocsBookmarks(editor).find(item=>item.name.toLowerCase()===name.toLowerCase());if(!bookmark)throw Error('This bookmark no longer exists.');return bookmark}
export function addDocsBookmark(editor:Editor,name:string):boolean{
 editable(editor);if(!validDocsBookmarkName(name))throw Error('Use a letter followed by up to 39 letters, numbers or underscores.');
 const bookmarks=listDocsBookmarks(editor);if(bookmarks.some(item=>item.name.toLowerCase()===name.toLowerCase()))throw Error('A bookmark with this name already exists.');if(bookmarks.length>=1000)throw Error('A document supports at most 1,000 bookmarks.');
 const {from}=editor.state.selection;if(!editor.state.doc.resolve(from).parent.inlineContent)throw Error('Place the cursor in a text paragraph or select text first.');
 const tr=editor.state.tr.insert(from,editor.schema.nodes.docsBookmark.create({name}));dispatchDocsAction(editor,tr);return true;
}
export function removeDocsBookmark(editor:Editor,name:string):boolean{
 editable(editor);const bookmark=target(editor,name),tr=editor.state.tr;
 editor.state.doc.descendants((node,position)=>{for(const mark of node.marks)if(mark.type.name==='link'&&mark.attrs.href==='#'+bookmark.name)tr.removeMark(position,position+node.nodeSize,mark)});
 tr.delete(bookmark.position,bookmark.position+1);dispatchDocsAction(editor,tr);return true;
}
export function gotoDocsBookmark(editor:Editor,name:string):boolean{
 if(editor.isDestroyed)throw Error('The document was closed.');const bookmark=target(editor,name);
 const node=editor.view.nodeDOM(bookmark.position) as HTMLElement|null;
 editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(bookmark.position+1))).scrollIntoView().setMeta('addToHistory',false));
 editor.view.focus();node?.scrollIntoView?.({block:'center'});return true;
}
export function insertDocsCrossReference(editor:Editor,name:string,label:string):boolean{
 editable(editor);const bookmark=target(editor,name);if(typeof label!=='string'||!label.trim()||label.length>1000)throw Error('Enter reference text from 1 to 1,000 characters.');
 if(bookmark.position>=editor.state.selection.from&&bookmark.position<editor.state.selection.to)throw Error('The reference selection cannot replace its own bookmark target.');
 const text=editor.schema.text(label,[editor.schema.marks.link.create({href:'#'+bookmark.name,target:null,rel:null})]);
 dispatchDocsAction(editor,editor.state.tr.replaceSelectionWith(text,false));return true;
}
export const DocsBookmarks=Node.create({
 name:'docsBookmark',inline:true,group:'inline',atom:true,selectable:false,
 addAttributes(){return {name:{default:null,parseHTML:element=>element.getAttribute('data-doc-bookmark'),renderHTML:attrs=>({'data-doc-bookmark':attrs.name,id:attrs.name})}}},
 parseHTML(){return [{tag:'span[data-doc-bookmark]',getAttrs:element=>validDocsBookmarkName(element.getAttribute('data-doc-bookmark'))?{}:false}]},
 renderHTML({HTMLAttributes}){return ['span',mergeAttributes(HTMLAttributes,{class:'docs-bookmark-anchor','aria-label':'Bookmark '+HTMLAttributes['data-doc-bookmark']})]},
 addProseMirrorPlugins(){const editor=this.editor;return [new Plugin({filterTransaction(tr){if(!tr.docChanged)return true;const names=new Set<string>();let valid=true;tr.doc.descendants(node=>{if(node.type.name!=='docsBookmark')return;const name=node.attrs.name;if(!validDocsBookmarkName(name)||names.has(String(name).toLowerCase()))valid=false;names.add(String(name).toLowerCase())});return valid&&names.size<=1000;},props:{handleClick(_view,_position,event){const link=(event.target as Element)?.closest?.('a[href^="#"]');if(!link)return false;const name=link.getAttribute('href')!.slice(1);if(!validDocsBookmarkName(name))return false;try{gotoDocsBookmark(editor,name);event.preventDefault();return true}catch{return false}}},appendTransaction(transactions,_old,state){
  if(!transactions.some(tr=>tr.docChanged))return;
  const names=new Set<string>();state.doc.descendants(node=>{if(node.type.name==='docsBookmark')names.add(node.attrs.name)});
  const tr=state.tr;let changed=false;state.doc.descendants((node,position)=>{for(const mark of node.marks)if(mark.type.name==='link'&&String(mark.attrs.href).startsWith('#')&&!names.has(String(mark.attrs.href).slice(1))){tr.removeMark(position,position+node.nodeSize,mark);changed=true}});return changed?tr:undefined;
 }})]}
});
