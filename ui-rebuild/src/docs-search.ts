import {Extension,type Editor} from '@tiptap/core';
import type {Node as DocNode} from '@tiptap/pm/model';
import {Plugin,PluginKey} from '@tiptap/pm/state';
import {Decoration,DecorationSet} from '@tiptap/pm/view';
import {closeHistory} from '@tiptap/pm/history';
export type SearchOptions={matchCase?:boolean;wholeWord?:boolean};
export type DocsMatch={from:number;to:number;text:string};
function matchesInDoc(doc:DocNode,query:string,options:SearchOptions={}):DocsMatch[]{
 if(!query||query.includes('\uFFFC'))return [];
 const result:DocsMatch[]=[],pattern=new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),options.matchCase?'gu':'giu');
 const word=(char:string)=>/[\p{L}\p{N}\p{M}_]/u.test(char);
 doc.descendants((node,position)=>{
  if(!node.isTextblock)return;
  const text=node.textBetween(0,node.content.size,'\n','\uFFFC');pattern.lastIndex=0;
  for(const match of text.matchAll(pattern)){
   const start=match.index,end=start+match[0].length,previous=text.charCodeAt(start-1),before=text.slice(start-(previous>=0xDC00&&previous<=0xDFFF?2:1),start),after=end<text.length?String.fromCodePoint(text.codePointAt(end)!):'';
   if(match[0].includes('\uFFFC')||(options.wholeWord&&(word(before)||word(after))))continue;
   result.push({from:position+1+start,to:position+1+end,text:match[0]});
  }return false;
 });return result;
}
export function findDocsMatches(editor:Editor,query:string,options:SearchOptions={}){return matchesInDoc(editor.state.doc,query,options)}
const searchKey=new PluginKey<{query:string;options:SearchOptions}>('docsFindReplace');
export const DocsSearch=Extension.create({
 name:'docsFindReplace',
 addProseMirrorPlugins(){return [new Plugin({key:searchKey,state:{init:()=>({query:'',options:{}}),apply:(tr,previous)=>tr.getMeta(searchKey)??previous},props:{decorations(state){
  const request=searchKey.getState(state)!;const matches=matchesInDoc(state.doc,request.query,request.options);
  return DecorationSet.create(state.doc,matches.map(match=>Decoration.inline(match.from,match.to,{class:'docs-search-match'+(state.selection.from===match.from&&state.selection.to===match.to?' current':'')})));
 }}})]},
});
export function updateDocsSearch(editor:Editor,query:string,options:SearchOptions={}){if(!editor.isDestroyed)editor.view.dispatch(editor.state.tr.setMeta(searchKey,{query,options}).setMeta('addToHistory',false))}
export function selectDocsMatch(editor:Editor,match:DocsMatch){editor.commands.setTextSelection({from:match.from,to:match.to});editor.commands.scrollIntoView()}
export function replaceDocsText(editor:Editor,query:string,replacement:string,options:SearchOptions={},target?:DocsMatch){
 if(!editor.isEditable)return 0;
 const matches=findDocsMatches(editor,query,options).filter(match=>!target||(match.from===target.from&&match.to===target.to));
 if(!matches.length)return 0;
 const tr=editor.state.tr;
 for(const match of [...matches].reverse()){
  const resolved=editor.state.doc.resolve(match.from),marks=resolved.nodeAfter?.marks??resolved.marks();
  if(!replacement)tr.delete(match.from,match.to);
  else if(replacement.includes('\n')&&resolved.parent.type.name!=='codeBlock'){
   const nodes=replacement.replace(/\r\n?/g,'\n').split('\n').flatMap((line,index)=>[...(index?[editor.schema.nodes.hardBreak.create()]:[]),...(line?[editor.schema.text(line,marks)]:[])]);tr.replaceWith(match.from,match.to,nodes);
  }else tr.replaceWith(match.from,match.to,editor.schema.text(replacement,marks));
 }
 editor.view.dispatch(closeHistory(tr));return matches.length;
}
