/** Bounded native-envelope validation for private JSON storage, not Office conversion.
 * The native editor revalidates rich document semantics before opening a cloud draft. */
export function validNativeCloudProject(p){
 if(!record(p)||p.format!=='adigun-native-preview'||p.version!==1||typeof p.title!=='string'||!p.title.trim()||p.title.length>200)return false;
 const d=p.document;
 if(!record(d)||!['docs','sheets','slides','pdf'].includes(d.kind)||!['id','name','location','modified','size','html'].every(k=>typeof d[k]==='string')||typeof d.starred!=='boolean'||!Number.isInteger(d.page)||d.page<1||d.name.length>1024||d.id.length>256||d.html.length>1500000||!record(d.cells)||Object.keys(d.cells).length>2600||!Object.entries(d.cells).every(([k,v])=>/^[A-Z]{1,3}[1-9][0-9]{0,5}$/.test(k)&&typeof v==='string'&&v.length<=100000)||!Array.isArray(d.slides)||d.slides.length<1||d.slides.length>200||!d.slides.every(s=>record(s)&&['title','subtitle','notes','theme'].every(k=>typeof s[k]==='string')))return false;
 for(const [key,kind,format] of [['docxSource','docs','docx-base64-v1'],['xlsxSource','sheets','xlsx-base64-v1'],['pptxSource','slides','pptx-base64-v1'],['pdfSource','pdf','pdf-base64-v1']]){
  const s=d[key];if(s===undefined)continue;
  if(d.kind!==kind||!record(s)||s.format!==format||typeof s.sourceName!=='string'||s.sourceName.length>1024||typeof s.data!=='string'||s.data.length>2097152||s.data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(s.data))return false;
  try{const raw=atob(s.data);if(btoa(raw)!==s.data||key!=='pdfSource'&&(!Number.isSafeInteger(s.byteLength)||s.byteLength!==raw.length||raw.length<22)||key==='pdfSource'&&(!Number.isInteger(s.pageCount)||s.pageCount<1||s.pageCount>200||!raw.startsWith('%PDF-')))return false}catch{return false}
 }
 const stack=[{value:p,depth:0}];let nodes=0;
 while(stack.length){const {value,depth}=stack.pop();if(++nodes>100000||depth>64)return false;if(value&&typeof value==='object')for(const [k,v]of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(k))return false;stack.push({value:v,depth:depth+1})}}
 return true;
}
function record(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
