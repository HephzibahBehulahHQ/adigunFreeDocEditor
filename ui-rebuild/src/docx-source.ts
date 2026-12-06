import {OfficeZipPackage} from './office-package.ts';
export const docxSourceLimits={bytes:20*1024*1024,sourceName:1024,xmlNodes:100000,xmlDepth:128} as const;
export type DocxSource={format:'docx-base64-v1';sourceName:string;byteLength:number;data:string};
const REL='http://schemas.openxmlformats.org/package/2006/relationships',DOCREL='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument',CONTENT='http://schemas.openxmlformats.org/package/2006/content-types',DOCUMENT='http://schemas.openxmlformats.org/wordprocessingml/2006/main',MAIN='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';
function partPath(target:string){
 if(!target||/^[a-z][a-z\d+.-]*:|^\/\//i.test(target)||/%2f|%5c/i.test(target)||/[\\\x00]/.test(target))throw Error('The Word package has an invalid document relationship.');
 const url=new URL(target,'https://office.invalid/');if(url.origin!=='https://office.invalid'||url.search||url.hash)throw Error('The Word package has an invalid document relationship.');
 const path=decodeURIComponent(url.pathname.slice(1));if(!path||/[\\\x00]/.test(path))throw Error('The Word package has an invalid document path.');return path;
}
function xmlRoot(pkg:OfficeZipPackage,path:string,namespace:string,name:string){
 if(typeof DOMParser==='undefined')throw Error('Word validation requires an XML parser.');
 const xml=new DOMParser().parseFromString(pkg.readXmlText(path),'application/xml');if(xml.getElementsByTagName('parsererror').length||xml.documentElement.namespaceURI!==namespace||xml.documentElement.localName!==name)throw Error('The Word package contains invalid '+name+' XML.');
 const stack:{node:Element;depth:number}[]=[{node:xml.documentElement,depth:0}];let count=0;while(stack.length){const {node,depth}=stack.pop()!;if(++count>docxSourceLimits.xmlNodes||depth>docxSourceLimits.xmlDepth)throw Error('Word identity XML exceeds the supported complexity limit.');for(const child of node.children)stack.push({node:child,depth:depth+1});}return xml.documentElement;
}
/** Validate retained transport and package identity. The importer separately validates editable document contents. */
export function assertDocxSourceBytes(bytes:Uint8Array):Uint8Array{
 if(!(bytes instanceof Uint8Array)||bytes.length<22||bytes.length>docxSourceLimits.bytes)throw Error('Choose a Word .docx file up to 20 MiB.');
 const pkg=new OfficeZipPackage(bytes,{compressedBytes:docxSourceLimits.bytes});
 const rels=xmlRoot(pkg,'_rels/.rels',REL,'Relationships'),main=[...rels.children].filter(node=>node.namespaceURI===REL&&node.localName==='Relationship'&&node.getAttribute('Type')===DOCREL);
 if(main.length!==1||!['Internal',null].includes(main[0].getAttribute('TargetMode')))throw Error('The package must identify one internal Word document.');
 const path=partPath(main[0].getAttribute('Target')??''),types=xmlRoot(pkg,'[Content_Types].xml',CONTENT,'Types');
 const matches=[...types.children].filter(node=>node.namespaceURI===CONTENT&&node.localName==='Override'&&partPath(node.getAttribute('PartName')??'')===path);
 if(matches.length!==1||matches[0].getAttribute('ContentType')!==MAIN)throw Error('Choose a .docx document, not another Office type, template or macro-enabled format.');
 xmlRoot(pkg,path,DOCUMENT,'document');return bytes;
}
function metadata(value:unknown):value is DocxSource{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;const source=value as Record<string,unknown>;
 return source.format==='docx-base64-v1'&&typeof source.sourceName==='string'&&source.sourceName.trim().length>0&&source.sourceName.length<=docxSourceLimits.sourceName&&!/[\x00-\x1f\x7f]/.test(source.sourceName)&&Number.isInteger(source.byteLength)&&Number(source.byteLength)>=22&&Number(source.byteLength)<=docxSourceLimits.bytes&&typeof source.data==='string'&&source.data.length<=Math.ceil(docxSourceLimits.bytes/3)*4&&source.data.length===Math.ceil(Number(source.byteLength)/3)*4&&source.data.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(source.data);
}
function decodeCanonical(source:DocxSource){
 const raw=atob(source.data);if(raw.length!==source.byteLength||btoa(raw)!==source.data)throw Error('The original Word data has invalid base64 or byte-length metadata.');return Uint8Array.from(raw,character=>character.charCodeAt(0));
}
export function isDocxSource(value:unknown):value is DocxSource{if(!metadata(value))return false;try{assertDocxSourceBytes(decodeCanonical(value));return true}catch{return false}}
export function makeDocxSource(bytes:Uint8Array,sourceName:string):DocxSource{
 assertDocxSourceBytes(bytes);let raw='';for(let at=0;at<bytes.length;at+=8192)raw+=String.fromCharCode(...bytes.subarray(at,at+8192));const source:DocxSource={format:'docx-base64-v1',sourceName,byteLength:bytes.length,data:btoa(raw)};if(!metadata(source))throw Error('The original Word filename or size is invalid.');return source;
}
/** Original input only: these bytes do not represent edits made in the application's document model. */
export function decodeDocxSource(source:DocxSource):Uint8Array{if(!metadata(source))throw Error('Invalid original Word metadata.');return assertDocxSourceBytes(decodeCanonical(source))}
