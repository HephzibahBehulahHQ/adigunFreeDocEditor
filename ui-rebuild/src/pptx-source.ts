import {OfficeZipPackage} from './office-package.ts';
export const pptxSourceLimits={bytes:16*1024*1024,sourceName:1024,xmlNodes:100000,xmlDepth:128} as const;
export type PptxSource={format:'pptx-base64-v1';sourceName:string;byteLength:number;data:string};
const REL='http://schemas.openxmlformats.org/package/2006/relationships',DOCREL='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument',CONTENT='http://schemas.openxmlformats.org/package/2006/content-types',PRESENTATION='http://schemas.openxmlformats.org/presentationml/2006/main',MAIN='application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml';
function partPath(target:string){
 if(!target||/^[a-z][a-z\d+.-]*:|^\/\//i.test(target)||/%2f|%5c/i.test(target)||/[\\\x00]/.test(target))throw Error('The PowerPoint package has an invalid presentation relationship.');
 const url=new URL(target,'https://office.invalid/');if(url.origin!=='https://office.invalid'||url.search||url.hash)throw Error('The PowerPoint package has an invalid presentation relationship.');
 const path=decodeURIComponent(url.pathname.slice(1));if(!path||/[\\\x00]/.test(path))throw Error('The PowerPoint package has an invalid presentation path.');return path;
}
function xmlRoot(pkg:OfficeZipPackage,path:string,namespace:string,name:string){
 if(typeof DOMParser==='undefined')throw Error('PowerPoint validation requires an XML parser.');
 const xml=new DOMParser().parseFromString(pkg.readXmlText(path),'application/xml');if(xml.getElementsByTagName('parsererror').length||xml.documentElement.namespaceURI!==namespace||xml.documentElement.localName!==name)throw Error('The PowerPoint package contains invalid '+name+' XML.');
 const stack:{node:Element;depth:number}[]=[{node:xml.documentElement,depth:0}];let count=0;while(stack.length){const {node,depth}=stack.pop()!;if(++count>pptxSourceLimits.xmlNodes||depth>pptxSourceLimits.xmlDepth)throw Error('PowerPoint identity XML exceeds the supported complexity limit.');for(const child of node.children)stack.push({node:child,depth:depth+1});}return xml.documentElement;
}
/** Validate retained transport and package identity. The importer separately validates editable slide contents. */
export function assertPptxSourceBytes(bytes:Uint8Array):Uint8Array{
 if(!(bytes instanceof Uint8Array)||bytes.length<22||bytes.length>pptxSourceLimits.bytes)throw Error('Choose a PowerPoint .pptx file up to 16 MiB.');
 const pkg=new OfficeZipPackage(bytes,{compressedBytes:pptxSourceLimits.bytes});
 const rels=xmlRoot(pkg,'_rels/.rels',REL,'Relationships'),main=[...rels.children].filter(node=>node.namespaceURI===REL&&node.localName==='Relationship'&&node.getAttribute('Type')===DOCREL);
 if(main.length!==1||!['Internal',null].includes(main[0].getAttribute('TargetMode')))throw Error('The package must identify one internal PowerPoint presentation.');
 const path=partPath(main[0].getAttribute('Target')??''),types=xmlRoot(pkg,'[Content_Types].xml',CONTENT,'Types');
 const matches=[...types.children].filter(node=>node.namespaceURI===CONTENT&&node.localName==='Override'&&partPath(node.getAttribute('PartName')??'')===path);
 if(matches.length!==1||matches[0].getAttribute('ContentType')!==MAIN)throw Error('Choose a .pptx presentation, not a document, template or macro-enabled format.');
 xmlRoot(pkg,path,PRESENTATION,'presentation');return bytes;
}
function metadata(value:unknown):value is PptxSource{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;const source=value as Record<string,unknown>;
 return source.format==='pptx-base64-v1'&&typeof source.sourceName==='string'&&source.sourceName.trim().length>0&&source.sourceName.length<=pptxSourceLimits.sourceName&&!/[\x00-\x1f\x7f]/.test(source.sourceName)&&Number.isInteger(source.byteLength)&&Number(source.byteLength)>=22&&Number(source.byteLength)<=pptxSourceLimits.bytes&&typeof source.data==='string'&&source.data.length<=Math.ceil(pptxSourceLimits.bytes/3)*4&&source.data.length===Math.ceil(Number(source.byteLength)/3)*4&&source.data.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(source.data);
}
function decodeCanonical(source:PptxSource){
 const raw=atob(source.data);if(raw.length!==source.byteLength||btoa(raw)!==source.data)throw Error('The original PowerPoint data has invalid base64 or byte-length metadata.');return Uint8Array.from(raw,character=>character.charCodeAt(0));
}
export function isPptxSource(value:unknown):value is PptxSource{if(!metadata(value))return false;try{assertPptxSourceBytes(decodeCanonical(value));return true}catch{return false}}
export function makePptxSource(bytes:Uint8Array,sourceName:string):PptxSource{
 assertPptxSourceBytes(bytes);let raw='';for(let at=0;at<bytes.length;at+=8192)raw+=String.fromCharCode(...bytes.subarray(at,at+8192));const source:PptxSource={format:'pptx-base64-v1',sourceName,byteLength:bytes.length,data:btoa(raw)};if(!metadata(source))throw Error('The original PowerPoint filename or size is invalid.');return source;
}
/** Original input only: these bytes do not represent edits made in the application's slide model. */
export function decodePptxSource(source:PptxSource):Uint8Array{if(!metadata(source))throw Error('Invalid original PowerPoint metadata.');return assertPptxSourceBytes(decodeCanonical(source))}
