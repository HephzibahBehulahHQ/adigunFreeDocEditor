/** Read-only extractable-text Find. Offsets remain in the original UTF-16 strings. */
export const pdfFindLimits={query:256,text:2_000_000,runs:30_000,results:1000} as const;
export type PdfFindRun={str:string;hasEOL?:boolean};
export type PdfFindPage={text:string;runs:{start:number;end:number;index:number}[]};
export type PdfFindMatch={page:number;start:number;end:number;snippet:string};
export function pdfFindPage(items:readonly unknown[]):PdfFindPage{
 if(items.length>pdfFindLimits.runs)throw Error('This page exceeds the 30,000 text-run search limit.');
 let text='';const runs:PdfFindPage['runs']=[];
 for(const item of items){if(!item||typeof item!=='object'||!('str'in item)||typeof item.str!=='string')continue;const start=text.length;if(start+item.str.length>pdfFindLimits.text)throw Error('This PDF exceeds the 2 million character search limit.');text+=item.str;runs.push({start,end:text.length,index:runs.length});if('hasEOL'in item&&item.hasEOL){if(text.length===pdfFindLimits.text)throw Error('This PDF exceeds the 2 million character search limit.');text+='\n';}}
 return{text,runs};
}
export function validatePdfFindQuery(query:string){if(query.length>pdfFindLimits.query)throw Error('Search for up to 256 characters.');return query;}
export function matchPdfFind(pages:readonly PdfFindPage[],query:string){
 validatePdfFindQuery(query);const matches:PdfFindMatch[]=[];let capped=false;const total=pages.reduce((sum,page)=>sum+page.text.length,0);if(total>pdfFindLimits.text)throw Error('This PDF exceeds the 2 million character search limit.');if(!query.length)return{matches,capped,hasText:false};
 const needle=query.toLowerCase();
 for(let page=0;page<pages.length;page++){const text=pages[page].text;const folded=text.toLowerCase();const starts:number[]=[],ends:number[]=[];let offset=0;
  for(const char of text){const lower=char.toLowerCase();for(let i=0;i<lower.length;i++){starts.push(offset);ends.push(offset+char.length)}offset+=char.length;}
  let from=0;for(;;){const index=folded.indexOf(needle,from);if(index<0)break;if(matches.length===pdfFindLimits.results){capped=true;break}const start=starts[index],end=ends[index+needle.length-1];matches.push({page:page+1,start,end,snippet:text.slice(Math.max(0,start-35),Math.min(text.length,end+55))});from=index+needle.length;}
  if(capped)break;
 }
 return{matches,capped,hasText:pages.some(page=>page.text.trim().length>0)};
}
export function nextPdfFindIndex(index:number,direction:1|-1,count:number){return count?(index<0?(direction===1?0:count-1):((index+direction)%count+count)%count):-1;}
export function pdfFindSegments(page:PdfFindPage,match:PdfFindMatch){return page.runs.flatMap(run=>{const start=Math.max(run.start,match.start),end=Math.min(run.end,match.end);return end>start?[{index:run.index,start:start-run.start,end:end-run.start}]:[]});}
/** Shared completion/navigation guard. Call allowed() at the instant of use, not capture time. */
export type PdfFindIdentity={source:object;documentId:string;findAccessKey?:string;query:string;pdf:object|null;blocked:boolean};
export function isCurrentPdfFind(snapshot:PdfFindIdentity,latest:PdfFindIdentity,task:number,generation:number,alive:boolean,allowed:()=>boolean){return alive&&task===generation&&snapshot.source===latest.source&&snapshot.documentId===latest.documentId&&snapshot.findAccessKey===latest.findAccessKey&&snapshot.query===latest.query&&snapshot.pdf===latest.pdf&&!latest.blocked&&allowed();}
