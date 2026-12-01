import {Inflate,strFromU8,strToU8} from 'fflate';
export type OfficeZipLimits={compressedBytes:number;entries:number;declaredBytes:number;partBytes:number;readBytes:number};
export const officeZipLimits:Readonly<OfficeZipLimits>=Object.freeze({compressedBytes:20*1024*1024,entries:4096,declaredBytes:64*1024*1024,partBytes:8*1024*1024,readBytes:24*1024*1024});
type Entry={name:string;method:number;crc:number;size:number;compressed:number;start:number;header:number;end:number};
const crcTable=Uint32Array.from({length:256},(_,index)=>{let value=index;for(let bit=0;bit<8;bit++)value=(value>>>1)^((value&1)?0xEDB88320:0);return value>>>0});
function crc32(bytes:Uint8Array){let value=0xFFFFFFFF;for(const byte of bytes)value=(value>>>8)^crcTable[(value^byte)&255];return (value^0xFFFFFFFF)>>>0}
function decodeUtf8(bytes:Uint8Array,label:string){
 let text:string;try{text=strFromU8(bytes)}catch{throw Error(label+' must use valid UTF-8.')}
 const encoded=strToU8(text);
 if(encoded.length!==bytes.length||!encoded.every((byte,index)=>byte===bytes[index])||Array.from(text).some(char=>{const code=char.codePointAt(0)!;return code>=0xD800&&code<=0xDFFF}))throw Error(label+' must use valid UTF-8.');
 return text;
}
/** Bounded ZIP transport, not proof that its XML is a compatible Office document.
 * No entry is extracted to disk and no external relationship is fetched. */
export class OfficeZipPackage{
 private archive:Uint8Array;
 private limits:OfficeZipLimits;
 private entries=new Map<string,Entry>();
 private cache=new Map<string,Uint8Array>();
 private readTotal=0;
 constructor(input:Uint8Array,requested:Partial<OfficeZipLimits>={}){
  this.limits={...officeZipLimits,...requested};
  for(const key of Object.keys(officeZipLimits) as (keyof OfficeZipLimits)[])if(!Number.isInteger(this.limits[key])||this.limits[key]<1||this.limits[key]>officeZipLimits[key])throw Error('Office package limits may only be reduced.');
  if(input.byteLength>this.limits.compressedBytes)throw Error('Office package exceeds the compressed file-size limit.');
  this.archive=new Uint8Array(input);const bytes=this.archive,view=new DataView(bytes.buffer);
  const within=(offset:number,length:number)=>Number.isInteger(offset)&&offset>=0&&length>=0&&offset+length<=bytes.length;
  if(bytes.length<22||view.getUint32(0,true)!==0x04034B50)throw Error('Choose an unencrypted ZIP-based Office document.');
  let end=-1;for(let offset=bytes.length-22;offset>=Math.max(0,bytes.length-65557);offset--)if(view.getUint32(offset,true)===0x06054B50&&offset+22+view.getUint16(offset+20,true)===bytes.length){end=offset;break}
  if(end<0)throw Error('Office ZIP directory is missing or damaged.');
  const count=view.getUint16(end+10,true),directorySize=view.getUint32(end+12,true),directory=view.getUint32(end+16,true);
  if(view.getUint16(end+4,true)||view.getUint16(end+6,true)||view.getUint16(end+8,true)!==count)throw Error('Multi-disk Office ZIP files are unsupported.');
  if(count===65535||directory===0xFFFFFFFF||directorySize===0xFFFFFFFF)throw Error('ZIP64 Office packages are unsupported.');
  if(!count||count>this.limits.entries||!within(directory,directorySize)||directory+directorySize!==end)throw Error('Office ZIP directory exceeds limits or is malformed.');
  let offset=directory,declared=0;
  for(let index=0;index<count;index++){
   if(!within(offset,46)||offset+46>directory+directorySize||view.getUint32(offset,true)!==0x02014B50)throw Error('Damaged Office ZIP directory entry.');
   const flags=view.getUint16(offset+8,true),method=view.getUint16(offset+10,true),crc=view.getUint32(offset+16,true),compressed=view.getUint32(offset+20,true),size=view.getUint32(offset+24,true),nameLength=view.getUint16(offset+28,true),extra=view.getUint16(offset+30,true),comment=view.getUint16(offset+32,true),header=view.getUint32(offset+42,true),next=offset+46+nameLength+extra+comment;
   if(flags&(1|64|8192))throw Error('Encrypted Office ZIP parts are unsupported.');
   if(method!==0&&method!==8)throw Error('Unsupported Office ZIP compression.');
   if([compressed,size,header].includes(0xFFFFFFFF)||view.getUint16(offset+34,true))throw Error('ZIP64 or multi-disk Office parts are unsupported.');
   if(!nameLength||nameLength>1024||next>directory+directorySize)throw Error('Invalid Office ZIP part name.');
   const rawName=bytes.subarray(offset+46,offset+46+nameLength);
   if(!(flags&2048)&&rawName.some(byte=>byte>=128))throw Error('Office ZIP part names require ASCII or UTF-8.');
   const name=decodeUtf8(rawName,'Office part name');
   if(name.startsWith('/')||name.includes('\\')||name.includes('\0')||name.split('/').some(segment=>segment==='..'||segment==='.')||this.entries.has(name))throw Error('Unsafe or duplicate Office ZIP part name.');
   declared+=size;if(declared>this.limits.declaredBytes)throw Error('Office ZIP declared expansion exceeds the limit.');
   if(!within(header,30)||header+30>directory||view.getUint32(header,true)!==0x04034B50)throw Error('Office ZIP local header is damaged.');
   const localFlags=view.getUint16(header+6,true),localMethod=view.getUint16(header+8,true),localNameLength=view.getUint16(header+26,true),localExtra=view.getUint16(header+28,true),start=header+30+localNameLength+localExtra;
   if(localFlags!==flags||localMethod!==method||localNameLength!==nameLength||!within(start,compressed)||start+compressed>directory)throw Error('Office ZIP headers disagree or exceed bounds.');
   if(!rawName.every((byte,i)=>bytes[header+30+i]===byte))throw Error('Office ZIP part names disagree.');
   if(!(flags&8)&&(view.getUint32(header+14,true)!==crc||view.getUint32(header+18,true)!==compressed||view.getUint32(header+22,true)!==size))throw Error('Office ZIP part sizes or checksums disagree.');
   if(method===0&&compressed!==size)throw Error('Stored Office ZIP part sizes disagree.');
   this.entries.set(name,{name,method,crc,size,compressed,start,header,end:start+compressed});offset=next;
  }
  if(offset!==directory+directorySize)throw Error('Unexpected Office ZIP directory data.');
  const ranges=[...this.entries.values()].sort((a,b)=>a.header-b.header);for(let i=1;i<ranges.length;i++)if(ranges[i].header<ranges[i-1].end)throw Error('Overlapping Office ZIP entries are unsupported.');
 }
 get partNames():readonly string[]{return Object.freeze([...this.entries.keys()])}
 hasPart(name:string){return this.entries.has(name)}
 readPart(name:string):Uint8Array{
  const cached=this.cache.get(name);if(cached)return new Uint8Array(cached);
  const entry=this.entries.get(name);if(!entry||name.endsWith('/'))throw Error('Office package part is missing: '+name);
  if(entry.size>this.limits.partBytes||this.readTotal+entry.size>this.limits.readBytes)throw Error('Office package part or cumulative read exceeds the limit.');
  let output:Uint8Array;
  if(entry.method===0)output=this.archive.slice(entry.start,entry.end);
  else{
   output=new Uint8Array(entry.size);let written=0;
   const inflater=new Inflate((chunk)=>{if(written+chunk.length>entry.size)throw Error('Office ZIP part expanded beyond its declared size.');output.set(chunk,written);written+=chunk.length});
   try{for(let start=entry.start;start<entry.end;start+=1024)inflater.push(this.archive.subarray(start,Math.min(entry.end,start+1024)),start+1024>=entry.end)}catch(error){throw Error(error instanceof Error?'Office ZIP decompression failed: '+error.message:'Office ZIP decompression failed.')}
   if(written!==entry.size)throw Error('Office ZIP expanded size does not match its directory.');
  }
  if(crc32(output)!==entry.crc)throw Error('Office ZIP CRC check failed for '+name);
  this.cache.set(name,output);this.readTotal+=output.length;return new Uint8Array(output);
 }
 readXmlText(name:string){
  const bytes=this.readPart(name);if(bytes[0]===0xFF&&bytes[1]===0xFE||bytes[0]===0xFE&&bytes[1]===0xFF)throw Error('UTF-16 Office XML is not supported by this import reader.');
  const text=decodeUtf8(bytes,'Office XML');
  const encoding=/^\uFEFF?\s*<\?xml[^>]*encoding=["']([^"']+)["']/i.exec(text)?.[1];
  if(encoding?.toLowerCase()==='us-ascii'&&bytes.some(byte=>byte>=128))throw Error('Office XML encoding declaration does not match its bytes.');
  if(encoding&&!['utf-8','utf8','us-ascii'].includes(encoding.toLowerCase()))throw Error('Unsupported Office XML encoding.');
  if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('Office XML declarations with document types or entities are unsupported.');
  return text;
 }
}
