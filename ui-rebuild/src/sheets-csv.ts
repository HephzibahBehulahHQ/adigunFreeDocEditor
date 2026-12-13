import {sheetGridLimits,sheetCellPattern,sheetCsvByteLimit,sheetBoundsLabel} from './sheets-limits.ts';
import {strToU8} from 'fflate';
export const csvLimits={bytes:sheetCsvByteLimit,rows:sheetGridLimits.rows,columns:sheetGridLimits.columns} as const;
function validateText(text:string){if(typeof text!=='string'||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text)||Array.from(text).some(char=>{const code=char.codePointAt(0)!;return code>=0xd800&&code<=0xdfff}))throw Error('CSV contains unsupported control characters or invalid Unicode.');if(strToU8(text).length>csvLimits.bytes)throw Error('CSV exceeds the 2 MiB limit. Use a native copy to retain larger data.');}
function parseDelimited(text:string,delimiter:','|'\t',stripBom:boolean):string[][]{
 validateText(text);if(stripBom&&text.startsWith('\ufeff'))text=text.slice(1);
 const rows:string[][]=[];let row:string[]=[],field='',state:'plain'|'quoted'|'closed'='plain',endedRecord=false;
 function fieldEnd(){if(row.length>=csvLimits.columns)throw Error('CSV exceeds the current '+csvLimits.columns+'-column worksheet limit.');row.push(field);field='';state='plain'}
 function rowEnd(){if(rows.length>=csvLimits.rows)throw Error('CSV exceeds the current '+csvLimits.rows+'-row worksheet limit.');rows.push(row);row=[]}
 for(let i=0;i<text.length;i++){
  const char=text[i];
  if(state==='quoted'){endedRecord=false;if(char==='"'){if(text[i+1]==='"'){field+='"';i++}else state='closed'}else field+=char;continue}
  if(state==='closed'&&char!==delimiter&&char!=='\r'&&char!=='\n')throw Error('Malformed CSV: unexpected text after a closing quote.');
  if(char==='"'){if(field.length)throw Error('Malformed CSV: quotes must start a field.');state='quoted';endedRecord=false}
  else if(char===delimiter){fieldEnd();endedRecord=false}
  else if(char==='\r'||char==='\n'){fieldEnd();rowEnd();if(char==='\r'&&text[i+1]==='\n')i++;endedRecord=true}
  else{field+=char;endedRecord=false}
 }
 if(state==='quoted')throw Error('Malformed CSV: an enclosed field has no closing quote.');
 if(!endedRecord||row.length||field.length||state==='closed'||rows.length===0){fieldEnd();rowEnd()}return rows;
}
export function parseCsv(text:string){return parseDelimited(text,',',true)}
export function parseTsv(text:string){return parseDelimited(text,'\t',false)}
export function csvToCells(text:string){const cells:Record<string,string>={};parseCsv(text).forEach((row,r)=>row.forEach((value,c)=>cells[String.fromCharCode(65+c)+(r+1)]=value));return cells}
function serializeDelimited(rows:string[][],delimiter:','|'\t'){
 if(!rows.length)return '\r\n';if(rows.length>csvLimits.rows)throw Error('CSV exceeds the current '+csvLimits.rows+'-row worksheet limit.');
 const text=rows.map(row=>{if(!row.length||row.length>csvLimits.columns)throw Error('CSV rows must contain 1–'+csvLimits.columns+' fields.');return row.map(value=>{validateText(value);return value.includes(delimiter)||/["\r\n\ufeff]|^\s|\s$/u.test(value)?'"'+value.replace(/"/g,'""')+'"':value}).join(delimiter)}).join('\r\n')+'\r\n';validateText(text);return text;
}
export function serializeCsv(rows:string[][]){return serializeDelimited(rows,',')}
export function serializeTsv(rows:string[][]){return serializeDelimited(rows,'\t')}
export function cellsToCsv(cells:Record<string,string>){
 const widths=new Map<number,number>();let lastRow=1;
 for(const [key,value]of Object.entries(cells)){const match=sheetCellPattern.exec(key);if(!match||typeof value!=='string')throw Error('CSV export supports cells '+sheetBoundsLabel+' only. Use a native copy to retain other data.');const r=Number(match[2]),c=match[1].charCodeAt(0)-64;lastRow=Math.max(lastRow,r);widths.set(r,Math.max(widths.get(r)??1,c))}
 return serializeCsv(Array.from({length:lastRow},(_,r)=>Array.from({length:widths.get(r+1)??1},(_,c)=>cells[String.fromCharCode(65+c)+(r+1)]??'')));
}
export function decodeCsv(bytes:Uint8Array){if(bytes.length>csvLimits.bytes)throw Error('Choose a UTF-8 CSV file up to 2 MiB.');try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)}catch{throw Error('CSV must use valid UTF-8 text. Other encodings are unsupported.')}}
export async function readCsvFile(file:File){if(!Number.isFinite(file.size)||file.size<0||file.size>csvLimits.bytes)throw Error('Choose a UTF-8 CSV file up to 2 MiB.');const bytes=typeof file.arrayBuffer==='function'?new Uint8Array(await file.arrayBuffer()):await new Promise<Uint8Array>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(new Uint8Array(reader.result as ArrayBuffer));reader.onerror=()=>reject(Error('The CSV file could not be read.'));reader.onabort=()=>reject(Error('CSV reading was cancelled.'));reader.readAsArrayBuffer(file)});return decodeCsv(bytes)}
