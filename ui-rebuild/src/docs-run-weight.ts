import {Extension} from '@tiptap/core';
/** Retain a normal-weight override inside a styled heading. Positive bold remains
 * the semantic bold mark so the existing ribbon state and commands stay useful. */
export const DocsRunWeight=Extension.create({
 name:'docsNormalRunWeight',
 addGlobalAttributes(){return [{types:['textStyle'],attributes:{fontWeight:{default:null,parseHTML:(element:HTMLElement)=>['normal','400'].includes(element.style.fontWeight)?'400':null,renderHTML:(attrs:Record<string,unknown>)=>attrs.fontWeight==='400'?{style:'font-weight: 400'}:{}}}}]},
});
