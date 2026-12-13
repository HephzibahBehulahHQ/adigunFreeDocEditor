import TextAlign from '@tiptap/extension-text-align';
import {Editor} from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {TextStyle,FontFamily,FontSize,Color} from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import {isSlideRich,plainSlideRich,type SlideRich} from './slides-rich.ts';
import {changeDocsFontSize} from './docs-format.ts';

export function defaultSlideTextRich(text:string,rich?:SlideRich,heading=false){if(rich)return rich;const content=plainSlideRich(text);if(heading)for(const paragraph of content.content)for(const node of paragraph.content??[])if(node.type==='text')node.marks=[{type:'bold'}];return content}

export function createSlideTextEditor(text:string,rich?:SlideRich,label='Slide text',placeholder=''){
 if(rich&&!isSlideRich(rich))throw Error('Unsupported slide text.');
 return new Editor({element:document.createElement('div'),extensions:[StarterKit.configure({undoRedo:false,heading:false,blockquote:false,bulletList:false,orderedList:false,listItem:false,listKeymap:false,code:false,codeBlock:false,horizontalRule:false,link:false,trailingNode:false}),TextStyle,FontFamily,FontSize,Color,TextAlign.configure({types:['paragraph']}),Highlight.configure({multicolor:true}),Subscript,Superscript],content:rich??plainSlideRich(text),editorProps:{attributes:{role:'textbox','aria-multiline':'true','aria-label':label,'aria-placeholder':placeholder,'data-slide-input':'slides-live-input','data-placeholder':placeholder},handlePaste(view,event){const text=event.clipboardData?.getData('text/plain');if(text===undefined)return false;event.preventDefault();view.dispatch(view.state.tr.insertText(text));return true}}});
}
export function readSlideRich(editor:Editor):SlideRich{
 const rich=editor.getJSON();
 // Tiptap includes null defaults. Persist only explicit, supported attributes.
 for(const p of rich.content??[]){if(p.attrs){p.attrs=Object.fromEntries(Object.entries(p.attrs).filter(([,v])=>v!==null));if(!Object.keys(p.attrs).length)delete p.attrs}}
 for(const p of rich.content??[])for(const n of p.content??[])if(n.marks){n.marks=n.marks.map(m=>({...m,...(m.attrs?{attrs:Object.fromEntries(Object.entries(m.attrs).filter(([,v])=>v!==null))}:{})})).filter(m=>m.type!=='textStyle'||Object.keys(m.attrs??{}).length>0)}
 if(!isSlideRich(rich))throw Error('Slide text exceeds the supported native formatting profile.');return rich;
}
export function runSlideFontCommand(editor:Editor,command:string,value?:string){
 const c=editor.chain();switch(command){
  case 'bold':return c.toggleBold().run();case 'italic':return c.toggleItalic().run();case 'underline':return c.toggleUnderline().run();case 'strikeThrough':return c.toggleStrike().run();
  case 'subscript':return c.unsetSuperscript().toggleSubscript().run();case 'superscript':return c.unsetSubscript().toggleSuperscript().run();
  case 'fontName':return ['Calibri','Arial','Times New Roman','Inter'].includes(value??'')&&c.setFontFamily(value!).run();
  case 'fontSize':return /^\d+(?:\.\d{1,2})?pt$/.test(value??'')&&parseFloat(value!)>=1&&parseFloat(value!)<=400&&c.setFontSize(value!).run();
  case 'growFont':return changeDocsFontSize(editor,1);case 'shrinkFont':return changeDocsFontSize(editor,-1);
  case 'foreColor':return /^#[a-f\d]{6}$/i.test(value??'')&&c.setColor(value!).run();
  case 'hiliteColor':return /^#[a-f\d]{6}$/i.test(value??'')&&c.setHighlight({color:value!}).run();
  case 'justifyLeft':return c.setTextAlign('left').run();case 'justifyCenter':return c.setTextAlign('center').run();case 'justifyRight':return c.setTextAlign('right').run();case 'justifyFull':return c.setTextAlign('justify').run();
  case 'clearFormatting':return c.unsetAllMarks().run();default:return false;
 }
}

export function readSlideAlignment(editor:Editor|undefined,fallback:'left'|'center'='left'){if(!editor)return null;const values=new Set<string>();const {from,to}=editor.state.selection;editor.state.doc.nodesBetween(from,to,node=>{if(node.type.name==='paragraph')values.add(node.attrs.textAlign??fallback)});return values.size===1?[...values][0]:null}
