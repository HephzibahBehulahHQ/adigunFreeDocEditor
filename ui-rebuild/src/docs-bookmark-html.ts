import DOMPurify from 'dompurify';
/** Browser native-import preflight. Matches the bookmark node's sanitized HTML parsing,
 * without importing editor/schema code into the native document validator. */
export function hasValidDocsBookmarkHtml(html:string):boolean{
 if(!/data-doc-bookmark/i.test(html))return true;
 try{
  const template=document.createElement('template');template.innerHTML=DOMPurify.sanitize(html);
  const names=new Set<string>();
  for(const node of template.content.querySelectorAll('span[data-doc-bookmark]')){
   const name=node.getAttribute('data-doc-bookmark')??'';
   // Invalid names are ignored by the existing schema parser, rather than becoming anchors.
   if(!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(name))continue;
   const key=name.toLowerCase();if(names.has(key)||names.size>=1000)return false;names.add(key);
  }
  return true;
 }catch{return false;}
}
