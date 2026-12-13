import {Extension} from '@tiptap/core';
/** Direct positive/negative emphasis overrides survive styled headings and native
 * saves. Positive semantic marks remain available to existing editor commands. */
export const DocsRunWeight=Extension.create({
 name:'docsNormalRunWeight',
 addGlobalAttributes(){return [{types:['textStyle'],attributes:{
  fontWeight:{default:null,parseHTML:(element:HTMLElement)=>['normal','400'].includes(element.style.fontWeight)?'400':['bold','700'].includes(element.style.fontWeight)?'700':null,renderHTML:(attrs:Record<string,unknown>)=>['400','700'].includes(String(attrs.fontWeight))?{style:'font-weight: '+attrs.fontWeight}:{}},
  fontStyle:{default:null,parseHTML:(element:HTMLElement)=>['normal','italic'].includes(element.style.fontStyle)?element.style.fontStyle:null,renderHTML:(attrs:Record<string,unknown>)=>['normal','italic'].includes(String(attrs.fontStyle))?{style:'font-style: '+attrs.fontStyle}:{}},
 }}]},
});
