import {toggleDocsScript} from './docs-font-settings.ts';
import {toggleDocsEmphasis} from './docs-font-style.ts';
import {insertDocsHyperlink} from './docs-links.ts';
import {DocsBookmarks,listDocsBookmarks} from './docs-bookmarks.ts';
import {documentStatistics} from './docs-statistics.ts';
import {DocsPageHistory,readDocsPageLayout} from './docs-page-history.ts';
import {isDocsPageLayout,type DocsPageLayout} from './docs-page-layout.ts';
import {isHistoryTransaction} from '@tiptap/pm/history';
import {Plugin} from '@tiptap/pm/state';
import {Editor,Extension,Node,mergeAttributes} from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {TextStyleKit} from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import {TableKit} from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import {DocsRunWeight} from './docs-run-weight.ts';
import {DocsBorders} from './docs-borders.ts';
import {DocsSearch} from './docs-search.ts';
import {DocsParagraphSpacing} from './docs-spacing.ts';
import {DocsStyles,applyDocsStyle,docsHeadingLevel} from './docs-styles.ts';
import {prepareDocsHtml,changeDocsFontSize} from './docs-format.ts';

// A selectable caret after a newly edited block object is useful, but merely
// selecting/searching a loaded document must never append saved content.
const DocsEmphasisShortcuts=Extension.create({name:'docsEmphasisShortcuts',priority:1100,addKeyboardShortcuts(){return {'Mod-b':()=>toggleDocsEmphasis(this.editor,'bold'),'Mod-i':()=>toggleDocsEmphasis(this.editor,'italic'),'Mod-,':()=>toggleDocsScript(this.editor,'subscript'),'Mod-.':()=>toggleDocsScript(this.editor,'superscript')}}});
const DocsTrailingParagraph=Extension.create({
 name:'docsTrailingParagraph',
 addProseMirrorPlugins(){return [new Plugin({appendTransaction:(transactions,_old,state)=>{
  if(!this.editor.isEditable||!transactions.some(tr=>tr.docChanged)||transactions.some(isHistoryTransaction)||_old.doc.content.eq(state.doc.content))return;
  if(['paragraph','heading','codeBlock'].includes(state.doc.lastChild?.type.name??''))return;
  return state.tr.insert(state.doc.content.size,state.schema.nodes.paragraph.create());
 }})]},
});
const PageBreak=Node.create({
 name:'pageBreak',group:'block',atom:true,selectable:true,
 parseHTML(){return [{tag:'div[data-page-break]'}]},
 renderHTML({HTMLAttributes}){return ['div',mergeAttributes(HTMLAttributes,{'data-page-break':'true',class:'document-page-break','aria-label':'Page break'})]},
});

const ParagraphLayout=Extension.create({
 name:'paragraphLayout',
 addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:{
  indent:{default:0,parseHTML:element=>{
   const css=element.style.marginLeft,raw=element.getAttribute('data-docs-indent'),exact=raw!==null&&/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)?Number(raw):NaN;
   if(Number.isFinite(exact)&&exact>=0&&exact<=480){
    // Native CSS serialization rounds long fractional values in some browsers.
    // Trust exact metadata only while it still describes that visible CSS value.
    const probe=document.createElement('span');probe.style.marginLeft=exact+'px';
    if(probe.style.marginLeft===css)return exact;
   }
   return Math.max(0,Math.min(480,parseFloat(css)||0));
  },renderHTML:attrs=>attrs.indent?{style:`margin-left: ${attrs.indent}px`,'data-docs-indent':String(attrs.indent)}:{}},
  class:{default:null,parseHTML:element=>element.classList.contains('lead')?'lead':null,renderHTML:attrs=>attrs.class==='lead'?{class:'lead'}:{}},
 }}]},
});
function indentParagraphs(editor:Editor,delta:number){
 const {from,to}=editor.state.selection;const tr=editor.state.tr;let changed=false;
 editor.state.doc.nodesBetween(from,to,(node,position)=>{
  if(!['paragraph','heading'].includes(node.type.name))return;
  const indent=Math.max(0,Math.min(480,Number(node.attrs.indent??0)+delta));
  if(indent!==Number(node.attrs.indent??0)){tr.setNodeMarkup(position,undefined,{...node.attrs,indent});changed=true}
  return false;
 });
 if(changed)editor.view.dispatch(tr);return changed;
}
export function createDocsEditor(html:string,pageLayout?:DocsPageLayout):Editor{
 if(pageLayout!==undefined&&!isDocsPageLayout(pageLayout))throw Error('Invalid Docs page layout.');
 const editor=new Editor({
  element:document.createElement('div'),
  extensions:[StarterKit.configure({link:{openOnClick:false,autolink:false},trailingNode:false}),TextStyleKit.configure({backgroundColor:{types:['textStyle','paragraph','heading']},fontFamily:{types:['textStyle','paragraph','heading']},fontSize:{types:['textStyle','paragraph','heading']},color:{types:['textStyle','paragraph','heading']},lineHeight:{types:['textStyle','paragraph','heading']}}),Highlight.configure({multicolor:true}),TextAlign.configure({types:['heading','paragraph']}),TableKit.configure({table:{resizable:true}}),Image.configure({allowBase64:true}),Subscript,Superscript,PageBreak,ParagraphLayout,DocsStyles,DocsParagraphSpacing,DocsSearch,DocsTrailingParagraph,DocsBorders,DocsRunWeight,DocsEmphasisShortcuts,DocsPageHistory,DocsBookmarks],
  content:prepareDocsHtml(html),
  // Native saves and Word imports carry significant edge/multiple spaces/tabs.
  // Literal HTML newlines normalize to this schema's hardBreak nodes.
  parseOptions:{preserveWhitespace:true},
  editorProps:{transformPastedHTML:prepareDocsHtml,attributes:{class:'document-editor',role:'textbox','aria-label':'Document text','aria-multiline':'true','data-editor-engine':'docs-structured-core','data-doc-history':'docs-history-boundaries','data-doc-page-history':'docs-page-layout-history',spellcheck:'true'}},
 });
 try{listDocsBookmarks(editor)}catch(error){editor.destroy();throw error;}
 if(pageLayout)editor.view.dispatch(editor.state.tr.setDocAttribute('pageLayout',{...pageLayout,margins:{...pageLayout.margins}}).setMeta('addToHistory',false));
 return editor;
}

// A document owns its editor session. Moving between module tabs must not reset its
// selection, marks or undo/redo history. Persistence continues to use native HTML.
const sessions=new Map<string,Editor>();
const changeHandlers=new Map<string,(html:string,pageLayout?:DocsPageLayout)=>void>();
export function setDocsChangeHandler(id:string,handler:(html:string,pageLayout?:DocsPageLayout)=>void){changeHandlers.set(id,handler)}
export function getDocsSession(id:string){return sessions.get(id)}
export function ensureDocsSession(id:string,html:string,pageLayout?:DocsPageLayout){
 let editor=sessions.get(id);
 if(!editor||editor.isDestroyed){editor=createDocsEditor(html,pageLayout);editor.on('update',({editor:changed})=>changeHandlers.get(id)?.(changed.getHTML(),readDocsPageLayout(changed)));sessions.set(id,editor)}
 return editor;
}
export function destroyDocsSession(id:string){changeHandlers.delete(id);sessions.get(id)?.destroy();sessions.delete(id)}
export function destroyDocsSessions(){for(const editor of sessions.values())editor.destroy();sessions.clear();changeHandlers.clear()}

/** Commands act on the structured editor selection, never global execCommand. */
export function runDocsCommand(editor:Editor,command:string,value?:string):boolean{
 const chain=editor.chain();
 switch(command){
  case 'bold':return toggleDocsEmphasis(editor,'bold');
  case 'italic':return toggleDocsEmphasis(editor,'italic');
  case 'underline':return chain.toggleUnderline().run();
  case 'strikeThrough':return chain.toggleStrike().run();
  case 'subscript':return toggleDocsScript(editor,'subscript');
  case 'superscript':return toggleDocsScript(editor,'superscript');
  case 'fontName':return chain.setFontFamily(value??'Calibri').run();
  case 'growFont':return changeDocsFontSize(editor,1);
  case 'shrinkFont':return changeDocsFontSize(editor,-1);
  case 'fontSize':return chain.setFontSize(({1:'8pt',2:'10pt',3:'11pt',4:'14pt',5:'18pt',6:'24pt',7:'36pt'} as Record<string,string>)[value??'3']??value??'11pt').run();
  case 'foreColor':return chain.setColor(value??'#000000').run();
  case 'hiliteColor':return chain.unsetBackgroundColor().setHighlight({color:value??'#fff09b'}).run();
  case 'justifyLeft':return chain.setTextAlign('left').run();
  case 'justifyCenter':return chain.setTextAlign('center').run();
  case 'justifyRight':return chain.setTextAlign('right').run();
  case 'justifyFull':return chain.setTextAlign('justify').run();
  case 'insertUnorderedList':return chain.toggleBulletList().run();
  case 'insertOrderedList':return chain.toggleOrderedList().run();
  case 'indent':return editor.isActive('listItem')?chain.sinkListItem('listItem').run():indentParagraphs(editor,24);
  case 'outdent':return editor.isActive('listItem')?chain.liftListItem('listItem').run():indentParagraphs(editor,-24);
  case 'formatBlock':return applyDocsStyle(editor,value==='p'?'Normal':value==='h2'?'Heading 2':value==='h3'?'Heading 3':'Heading 1');
  case 'docStyle':return applyDocsStyle(editor,value);
  case 'clearFormatting':return chain.unsetAllMarks().clearNodes().run();
  case 'insertHTML':return chain.insertContent(prepareDocsHtml(value??'')).run();
  case 'insertText':return value?chain.insertContent({type:'text',text:value}).run():false;
  case 'pageBreak':return chain.insertContent([{type:'pageBreak'},{type:'paragraph'}]).run();
  case 'undo':return chain.undo().run();
  case 'redo':return chain.redo().run();
  default:return false;
 }
}
export function insertDocsTable(editor:Editor,rows:number,cols:number){
 if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||rows>8||cols<1||cols>10)return false;
 return editor.chain().insertTable({rows,cols,withHeaderRow:true}).run();
}
export function insertDocsLink(editor:Editor,href:string,label?:string){return insertDocsHyperlink(editor,href,label)}
export function docsOutline(editor:Editor){
 const result:{title:string;level:number;position:number}[]=[];
 editor.state.doc.descendants((node,position)=>{const level=docsHeadingLevel(node);if(level)result.push({title:node.textContent,level,position})});
 return result;
}
export function docsWordCount(editor:Editor){return documentStatistics(editor).words}
