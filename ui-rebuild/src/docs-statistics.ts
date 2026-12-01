import type {Editor} from '@tiptap/core';
import type {Fragment,Node as ProseMirrorNode} from '@tiptap/pm/model';
export type DocsStatistics=Readonly<{words:number;characters:number;charactersWithoutSpaces:number;paragraphs:number}>;
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en-GB',{granularity:'word'}):undefined;
export const wordCountMethod=segmenter?'Unicode word segmentation (en-GB)':'Unicode token fallback';
export function countWords(text:string){if(segmenter){let count=0;for(const segment of segmenter.segment(text))if(segment.isWordLike)count++;return count}return text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu)?.length??0}
const cache=new WeakMap<Fragment,DocsStatistics>();
export function countDocsFragment(fragment:Fragment):DocsStatistics{
 const cached=cache.get(fragment);if(cached)return cached;
 const wordParts:string[]=[],characterParts:string[]=[];let paragraphs=0;
 function walk(node:ProseMirrorNode){
  if(node.isText){wordParts.push(node.text??'');characterParts.push(node.text??'');return}
  if(node.isTextblock&&node.textContent.trim())paragraphs++;
  if(node.type.name==='hardBreak'||node.isLeaf){wordParts.push(' ');return}
  node.forEach(walk);if(node.isBlock)wordParts.push('\n');
 }
 fragment.forEach(walk);const characters=Array.from(characterParts.join('').replace(/[\r\n\u2028\u2029]/g,''));
 const result=Object.freeze({words:countWords(wordParts.join('')),characters:characters.length,charactersWithoutSpaces:characters.filter(character=>!/^\s$/u.test(character)).length,paragraphs});cache.set(fragment,result);return result;
}
export function documentStatistics(editor:Editor){return countDocsFragment(editor.state.doc.content)}
export function readDocsStatistics(editor:Editor){return {document:documentStatistics(editor),selection:editor.state.selection.empty?undefined:countDocsFragment(editor.state.selection.content().content)}}
