import {sheetGridLimits,sheetBoundsLabel} from './sheets-limits.ts';
import {sheetBounds,sheetCell,type SheetRange} from './sheets-selection.ts';
import {normalizeSheetFormats,type SheetFormats} from './sheets-format.ts';
const key=(column:number,row:number)=>String.fromCharCode(65+column)+row;
const supportedFunctions=new Set(['SUM','AVERAGE','COUNT','MIN','MAX','ABS','ROUND']);
/** Parse the existing bounded expression grammar before rewriting references; never regex-rewrite numbers/names. */
export function insertRowsInSheetFormula(raw:string,start:number,count:number):string{
 if(!Number.isInteger(start)||start<1||start>sheetGridLimits.rows||!Number.isInteger(count)||count<1||count>sheetGridLimits.rows||start+count-1>sheetGridLimits.rows)throw Error('Inserted rows must remain within '+sheetBoundsLabel+'.');
 if(!raw.startsWith('='))return raw;if(raw.length>4096)throw Error('Insert Rows refuses formulas longer than the supported grammar limit.');
 type Token={text:string;from:number;to:number;kind:'number'|'ref'|'name'|'symbol'};const tokens:Token[]=[];let offset=1;
 while(offset<raw.length){const source=raw.slice(offset),space=/^\s+/.exec(source);if(space){offset+=space[0].length;continue}const number=/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(source),name=/^[A-Za-z]+[0-9]*/.exec(source);let text:string,kind:Token['kind'];if(number){text=number[0];kind='number'}else if(name){text=name[0];kind=/\d/.test(text)?'ref':'name';if(kind==='ref'&&!sheetCell(text.toUpperCase()))throw Error('Insert Rows requires canonical '+sheetBoundsLabel+' formula references.');if(kind==='name'&&!supportedFunctions.has(text.toUpperCase()))throw Error('Insert Rows does not support this formula function or named reference.')}else if('()+-*/^%:,'.includes(source[0])){text=source[0];kind='symbol'}else throw Error('Insert Rows refuses unsupported formula syntax.');tokens.push({text,from:offset,to:offset+text.length,kind});offset+=text.length;if(tokens.length>4096)throw Error('Insert Rows formula exceeds the token limit.');}
 let position=0,depth=0;const peek=()=>tokens[position]?.text,take=(text:string)=>peek()===text?(position++,true):false;
 const invalid=():never=>{throw Error('Insert Rows refuses unsupported or malformed formula syntax.')};
 function primary(){if(++depth>64)throw Error('Insert Rows formula nesting exceeds the supported limit.');try{if(take('(')){expression();if(!take(')'))invalid();return}const token=tokens[position++];if(!token)invalid();if(token.kind==='number')return;if(token.kind==='ref'){if(take(':')){if(tokens[position++]?.kind!=='ref')invalid()}return}if(token.kind==='name'){if(!take('('))invalid();let args=0;if(!take(')')){do{expression();args++}while(take(','));if(!take(')'))invalid()}const name=token.text.toUpperCase();if(name==='ABS'&&args!==1||name==='ROUND'&&args!==2)invalid();return}invalid()}finally{depth--}}
 function unary(){if(take('+')||take('-')){if(++depth>64)throw Error('Insert Rows formula nesting exceeds the supported limit.');try{unary()}finally{depth--}}else{primary();while(take('%')){/* postfix percent */}}}
 function power(){unary();if(take('^')){if(++depth>64)throw Error('Insert Rows formula nesting exceeds the supported limit.');try{power()}finally{depth--}}}
 function product(){power();while(take('*')||take('/'))power()}
 function expression(){product();while(take('+')||take('-'))product()}
 expression();if(position!==tokens.length)invalid();let result='',cursor=0;
 for(const token of tokens){if(token.kind!=='ref')continue;const row=Number(token.text.slice(1)),target=row>=start?row+count:row;if(target>sheetGridLimits.rows)throw Error('Insert Rows would move a formula reference outside '+sheetBoundsLabel+'.');result+=raw.slice(cursor,token.from)+token.text[0]+target;cursor=token.to;}
 result+=raw.slice(cursor);if(result.length>4096)throw Error('Insert Rows would exceed the supported formula length.');return result;
}
export function planInsertSheetRows(cells:Record<string,string>,formats:SheetFormats,selection:SheetRange){
 const b=sheetBounds(selection),start=b.top,count=b.bottom-b.top+1,source=normalizeSheetFormats(formats),nextCells:Record<string,string>=Object.create(null),nextFormats:SheetFormats=Object.create(null);let units=0,outputUnits=0;
 for(const address of Object.keys(cells)){const cell=sheetCell(address),value=cells[address];if(!cell||typeof value!=='string')throw Error('Insert Rows requires canonical '+sheetBoundsLabel+' text cells.');units+=value.length;if(units>4*1024*1024)throw Error('Insert Rows exceeds the worksheet text budget.');const row=cell.row>=start?cell.row+count:cell.row;if(row>sheetGridLimits.rows)throw Error('Insert Rows would overflow existing cells, including explicit blank cells. No data was discarded.');const updated=insertRowsInSheetFormula(value,start,count);outputUnits+=updated.length;if(outputUnits>4*1024*1024)throw Error('Insert Rows output exceeds the worksheet text budget.');nextCells[key(cell.column,row)]=updated;}
 for(const [address,format]of Object.entries(source)){const cell=sheetCell(address)!,row=cell.row>=start?cell.row+count:cell.row;if(row>sheetGridLimits.rows)throw Error('Insert Rows would overflow direct cell formats. No formatting was discarded.');nextFormats[key(cell.column,row)]={...format};}
 return {cells:nextCells,formats:normalizeSheetFormats(nextFormats),range:{anchor:key(b.left,start),focus:key(b.right,start+count-1)},start,count};
}
