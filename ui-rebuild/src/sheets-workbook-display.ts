import {sheetAddressPattern} from './sheets-limits.ts';
import {parseTypedSheetExpression,type TypedSheetExpression} from './typed-sheet-expression.ts';
import {formatSheetDisplay} from './sheets-format.ts';
import type {SheetWorkbook,SheetWorksheet,SheetFormulaCache} from './sheets-workbook.ts';
type Scalar={value:number|string|boolean;kind:'number'|'string'|'boolean'|'blank';ref?:boolean};type Value=Scalar|Value[];
class Unsupported extends Error{}class FormulaError extends Error{}
function unknown():never{throw new Unsupported('Formula preserved; recalculation is not available for this expression.')}function fail(s:string):never{throw new FormulaError(s)}
const scalar=(value:number|string|boolean,kind:Scalar['kind']=typeof value as Scalar['kind']):Scalar=>({value,kind});
function number(v:Value):number{if(Array.isArray(v))return fail('#VALUE!');if(v.kind==='blank')return 0;if(v.kind==='boolean')return v.value?1:0;const n=Number(v.value);return Number.isFinite(n)?n:fail('#VALUE!')}
const finite=(n:number)=>Number.isFinite(n)?n:fail('#NUM!');
function evaluator(w:SheetWorkbook){
 let work=0,evaluationDepth=0;const memo=new Map<string,Scalar>();
 const spend=()=>{if(++work>20000)unknown()};
 function cache(c:SheetFormulaCache){if(c.type==='error')return fail(c.value);return c.type==='boolean'?scalar(c.value==='TRUE'):c.type==='number'?scalar(Number(c.value)):scalar(c.value,'string')}
 function read(index:number,address:string,seen:Set<string>):Scalar{
  spend();if(seen.size>128)unknown();address=address.replace(/\$/g,'').toUpperCase();const sheet=w.worksheets[index],id=index+':'+address;
  if(!sheet||!sheetAddressPattern.test(address))return fail('#REF!');if(seen.has(id))return fail('#CYCLE!');const ready=memo.get(id);if(ready)return {...ready,ref:true};
  const raw=sheet.cells[address],type=sheet.cellTypes[address];let value:Scalar;
  if(raw===undefined)value=scalar('','blank');
  else if(type==='formula'){
   const next=new Set(seen);next.add(id);
   if(sheet.formulaCaches[address])value=cache(sheet.formulaCaches[address]);
   else {const result=evaluate(parseTypedSheetExpression(raw,spend,unknown),index,next);if(Array.isArray(result))unknown();value=result.kind==='blank'?scalar(0):result;}
  }else if(type==='number')value=scalar(Number(raw));
  else if(type==='boolean')value=scalar(raw==='TRUE');
  else if(type==='error')return fail(raw);
  else if(type==='date'){
   const time=Date.parse(raw.includes('T')&&!/(?:Z|[+-]\d\d:\d\d)$/i.test(raw)?raw+'Z':raw);let days=(time-(w.date1904?Date.UTC(1904,0,1):Date.UTC(1899,11,31)))/86400000;if(!w.date1904&&time>=Date.UTC(1900,2,1))days++;value=scalar(days);
  }else value=scalar(raw,'string');
  memo.set(id,value);return {...value,ref:true};
 }
 function logical(value:Value):boolean{
  if(Array.isArray(value))unknown();if(value.kind==='blank')return false;if(value.kind==='boolean')return Boolean(value.value);if(value.kind==='number')return Number(value.value)!==0;return unknown();
 }
 function comparison(value:Value):number{
  if(Array.isArray(value)||value.kind!=='number'&&value.kind!=='blank')unknown();return value.kind==='blank'?0:Number(value.value);
 }
 function evaluate(expression:TypedSheetExpression,sheet:number,seen:Set<string>):Value{
  spend();if(++evaluationDepth>256)unknown();try{
   if(expression.kind==='literal')return typeof expression.value==='number'?scalar(finite(expression.value)):scalar(expression.value);
   if(expression.kind==='error')return fail(expression.code);
   if(expression.kind==='name')return unknown();
   if(expression.kind==='reference'){
    const index=expression.sheet===undefined?sheet:w.worksheets.findIndex(value=>value.name.toLocaleLowerCase('en-US')===expression.sheet!.toLocaleLowerCase('en-US'));
    if(index<0)return fail('#REF!');if(!expression.end)return read(index,expression.start,seen);
    const start=expression.start,end=expression.end,values:Value[]=[];
    for(let row=Math.min(Number(start.slice(1)),Number(end.slice(1)));row<=Math.max(Number(start.slice(1)),Number(end.slice(1)));row++)for(let col=Math.min(start.charCodeAt(0),end.charCodeAt(0));col<=Math.max(start.charCodeAt(0),end.charCodeAt(0));col++)values.push(read(index,String.fromCharCode(col)+row,seen));return values;
   }
   if(expression.kind==='unary'){
    const value=number(evaluate(expression.value,sheet,seen));return scalar(expression.operator==='-'?-value:expression.operator==='%'?value/100:value);
   }
   if(expression.kind==='chain'){
    let value=evaluate(expression.values[0],sheet,seen);for(let index=0;index<expression.operators.length;index++){
     const operator=expression.operators[index];
     if(operator==='/'){const right=number(evaluate(expression.values[index+1],sheet,seen));if(right===0)return fail('#DIV/0!');value=scalar(finite(number(value)/right))}
     else {const left=number(value),right=number(evaluate(expression.values[index+1],sheet,seen));value=scalar(finite(operator==='+'?left+right:operator==='-'?left-right:operator==='*'?left*right:left**right))}
    }return value;
   }
   if(expression.kind==='comparison'){
    const left=comparison(evaluate(expression.left,sheet,seen)),right=comparison(evaluate(expression.right,sheet,seen)),operator=expression.operator;
    return scalar(operator==='='?left===right:operator==='<>'?left!==right:operator==='<'?left<right:operator==='>'?left>right:operator==='<='?left<=right:left>=right);
   }
   const fn=expression.name;
   if(fn==='IF'){
    if(expression.args.length!==3)return unknown();const selected=logical(evaluate(expression.args[0],sheet,seen))?1:2;
    // Other branches were parsed and budgeted, but may not read cells or raise evaluation errors.
    return evaluate(expression.args[selected],sheet,seen);
   }
   if(!['SUM','AVERAGE','COUNT','MIN','MAX','ABS','ROUND','TRUE','FALSE'].includes(fn))return unknown();
   const args=expression.args.map(value=>evaluate(value,sheet,seen));
   if(fn==='TRUE'||fn==='FALSE'){if(args.length)unknown();return scalar(fn==='TRUE')}
   if(!args.length)unknown();
   if(fn==='ABS'){if(args.length!==1)return fail('#VALUE!');return scalar(Math.abs(number(args[0])))}
   if(fn==='ROUND'){
    if(args.length!==2)return fail('#VALUE!');const input=number(args[0]),digits=number(args[1]);if(!Number.isInteger(digits)||Math.abs(digits)>15)return fail('#NUM!');
    const shift=(value:number,places:number)=>{const [mantissa,exponent='0']=String(value).split('e');return Number(mantissa+'e'+(Number(exponent)+places))},scaled=shift(Math.abs(input),digits);
    return scalar(finite(Number.isFinite(scaled)?Math.sign(input)*shift(Math.round(scaled),-digits):input));
   }
   const flat:Scalar[]=[];const flatten=(value:Value)=>Array.isArray(value)?value.forEach(flatten):flat.push(value);args.forEach(flatten);const numbers:number[]=[];
   for(const value of flat){if(value.kind==='number')numbers.push(Number(value.value));else if(!value.ref&&value.kind!=='blank'){if(value.kind==='boolean')numbers.push(value.value?1:0);else if(String(value.value).trim()!==''&&Number.isFinite(Number(value.value)))numbers.push(Number(value.value));else if(fn!=='COUNT')return fail('#VALUE!')}}
   if(fn==='COUNT')return scalar(numbers.length);if(fn==='AVERAGE'&&!numbers.length)return fail('#DIV/0!');const total=numbers.reduce((a,b)=>a+b,0);
   return scalar(finite(fn==='SUM'?total:fn==='AVERAGE'?total/numbers.length:fn==='MIN'?(numbers.length?Math.min(...numbers):0):(numbers.length?Math.max(...numbers):0)));
  }finally{evaluationDepth--}
 }
 return read;
}
function excelDate(serial:number,date1904:boolean,timeOnly=false){const day=Math.floor(serial),seconds=Math.round((serial-day)*86400),time=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');if(timeOnly)return time;if(!date1904&&day===60)return '1900-02-29'+(seconds?' '+time:'');const date=new Date((date1904?Date.UTC(1904,0,1):Date.UTC(1899,11,31))+(day-(!date1904&&day>=60?1:0))*86400000);return Number.isFinite(date.getTime())?date.toISOString().slice(0,10)+(seconds?' '+time:''):String(serial)}
function present(v:Scalar,sheet:SheetWorksheet,key:string,date1904:boolean){if(v.kind!=='number')return v.kind==='boolean'?v.value?'TRUE':'FALSE':String(v.value);const n=Number(v.value),raw=String(Number(n.toPrecision(15))),code=sheet.formatCodes?.[key];if(!code)return formatSheetDisplay(raw,sheet.cellFormats[key]??{});const id=code.startsWith('builtin:')?Number(code.slice(8)):undefined,custom=code.startsWith('custom:')?code.slice(7):code,syntax=custom.replace(/"[^"]*"|\\./g,'');if(id!==undefined&&([14,15,16,17,22,...Array.from({length:10},(_,i)=>27+i),...Array.from({length:9},(_,i)=>50+i)].includes(id))||id===undefined&&/[yd]/i.test(syntax))return excelDate(n,date1904);if(id!==undefined&&[18,19,20,21,45,46,47].includes(id)||id===undefined&&/[hs]/i.test(syntax))return excelDate(n,date1904,true);if(id===1||id===2)return formatSheetDisplay(raw,{numberFormat:'Number',decimals:id===1?0:2});if(id===3||id===4)return new Intl.NumberFormat('en-US',{minimumFractionDigits:id===3?0:2,maximumFractionDigits:id===3?0:2}).format(n);if(id===9||id===10)return formatSheetDisplay(raw,{numberFormat:'Percentage',decimals:id===9?0:2});if(id===undefined){const match=/^("\$")?([#0,]+)(?:\.(0+))?(%)?$/.exec(custom);if(match){const digits=match[3]?.length??0;if(digits<=10){if(match[1])return formatSheetDisplay(raw,{numberFormat:'Currency',decimals:digits});if(match[4])return formatSheetDisplay(raw,{numberFormat:'Percentage',decimals:digits});return new Intl.NumberFormat('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits,minimumIntegerDigits:Math.min(21,Math.max(1,(match[2].match(/0/g)??[]).length)),useGrouping:match[2].includes(',')}).format(n)}}}return raw;}
export type WorkbookCellDisplay={value:string;source:'literal'|'cached'|'calculated'|'unavailable';reason?:string;numericValue?:number;resultType?:Scalar['kind']|'error'};
/** Validated workbook required. Per-call memo never leaks stale values across immutable edits. */
export function displayWorkbookCell(workbook:SheetWorkbook,index:number,key:string):WorkbookCellDisplay{const sheet=workbook.worksheets[index];if(!sheet||!sheetAddressPattern.test(key))return {value:'#REF!',source:'calculated'};const type=sheet.cellTypes[key];try{const result=evaluator(workbook)(index,key,new Set());return {value:type==='date'?sheet.cells[key]??'':present(result,sheet,key,!!workbook.date1904),resultType:result.kind,...(result.kind==='number'?{numericValue:Number(result.value)}:{}),source:type==='formula'?(sheet.formulaCaches[key]?'cached':'calculated'):'literal'}}catch(reason){if(reason instanceof FormulaError)return {value:reason.message,resultType:'error',source:type==='formula'&&sheet.formulaCaches[key]?'cached':'calculated'};if(reason instanceof Unsupported)return {value:sheet.cells[key]??'',source:'unavailable',reason:reason.message};throw reason}}
