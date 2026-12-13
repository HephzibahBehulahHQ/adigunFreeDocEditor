import {sheetGridLimits} from './sheets-limits.ts';
// Bounded spreadsheet expressions. No JavaScript evaluation or external references.
type Value=number|string|Value[];
class FormulaError extends Error{}
const fail=(code:string):never=>{throw new FormulaError(code)};
export function calculate(raw:string,cells:Record<string,string>,seen=new Set<string>()):string{
 const memo=new Map<string,string>();let work=0;
 const spend=()=>{if(++work>10000)fail('#LIMIT!')};
 const address=(value:string)=>{const m=/^([A-Z]+)([0-9]+)$/i.exec(value);if(!m||m[1].length!==1||Number(m[2])<1||Number(m[2])>sheetGridLimits.rows)fail('#REF!');return m![1].toUpperCase()+Number(m![2])};
 const number=(v:Value):number=>{if(Array.isArray(v))return fail('#VALUE!');if(typeof v==='string'&&v.startsWith('#'))return fail(v);if(v==='')return 0;const n=Number(v);return Number.isFinite(n)?n:fail('#VALUE!')};
 const finite=(n:number)=>Number.isFinite(n)?n:fail('#NUM!');
 function evaluate(source:string,visiting:Set<string>,depth:number):string{
  if(!source.startsWith('='))return source;
  if(depth>128||source.length>4096)fail('#LIMIT!');
  let pos=1,nesting=0;
  const space=()=>{while(/\s/.test(source[pos]??'')&&pos<source.length)pos++};
  const take=(s:string)=>{space();if(source.slice(pos,pos+s.length)===s){pos+=s.length;return true}return false};
  const cell=(key:string):string=>{spend();key=address(key);if(visiting.has(key))return fail('#CYCLE!');const cached=memo.get(key);if(cached!==undefined)return cached;const next=new Set(visiting);next.add(key);const result=evaluate(cells[key]??'',next,depth+1);if(result.startsWith('#'))fail(result);memo.set(key,result);return result};
  function primary():Value{
   spend();if(++nesting>64)fail('#LIMIT!');
   try{
    space();if(take('(')){const value=expression();if(!take(')'))fail('#FORMULA?');return value}
    const n=/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(source.slice(pos));if(n){pos+=n[0].length;return finite(Number(n[0]))}
    const name=/^[A-Za-z]+[0-9]*/.exec(source.slice(pos));if(!name)return fail('#FORMULA?');pos+=name[0].length;const key=name[0].toUpperCase();
    if(/\d/.test(key)){
     if(take(':')){space();const end=/^[A-Za-z]+[0-9]+/.exec(source.slice(pos));if(!end)fail('#FORMULA?');pos+=end![0].length;const a=address(key),b=address(end![0]);const values:Value[]=[];for(let r=Math.min(Number(a.slice(1)),Number(b.slice(1)));r<=Math.max(Number(a.slice(1)),Number(b.slice(1)));r++)for(let c=Math.min(a.charCodeAt(0),b.charCodeAt(0));c<=Math.max(a.charCodeAt(0),b.charCodeAt(0));c++)values.push(cell(String.fromCharCode(c)+r));return values}
     return cell(key);
    }
    if(!take('('))fail('#FORMULA?');const args:Value[]=[];if(!take(')')){do{args.push(expression())}while(take(','));if(!take(')'))fail('#FORMULA?')}
    const values=args.flat();for(const v of values)if(typeof v==='string'&&v.startsWith('#'))fail(v);
    const nums=values.filter(v=>typeof v==='number'||typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))).map(number);
    if(key==='ABS'){if(args.length!==1||Array.isArray(args[0]))fail('#VALUE!');return Math.abs(number(args[0]))}
    if(key==='ROUND'){if(args.length!==2||args.some(Array.isArray))fail('#VALUE!');const digits=number(args[1]);if(!Number.isInteger(digits)||Math.abs(digits)>15)fail('#NUM!');const input=number(args[0]),shift=(n:number,d:number)=>{const [mantissa,exponent='0']=String(n).split('e');return Number(mantissa+'e'+(Number(exponent)+d))},scaled=shift(Math.abs(input),digits);return finite(Number.isFinite(scaled)?Math.sign(input)*shift(Math.round(scaled),-digits):input)}
    if(!['SUM','AVERAGE','COUNT','MIN','MAX'].includes(key))fail('#FORMULA?');
    const sum=nums.reduce((a,b)=>a+b,0);
    return finite(key==='SUM'?sum:key==='COUNT'?nums.length:key==='AVERAGE'?(nums.length?sum/nums.length:0):key==='MIN'?(nums.length?Math.min(...nums):0):(nums.length?Math.max(...nums):0));
   }finally{nesting--}
  }
  function unary():Value{if(take('+')){if(++nesting>64)fail('#LIMIT!');try{return number(unary())}finally{nesting--}}if(take('-')){if(++nesting>64)fail('#LIMIT!');try{return -number(unary())}finally{nesting--}}let v=primary();while(take('%')){spend();v=number(v)/100}return v}
  function power():Value{const v=unary();if(take('^')){if(++nesting>64)fail('#LIMIT!');try{return finite(number(v)**number(power()))}finally{nesting--}}return v}
  function product():Value{let v=power();for(;;){if(take('*'))v=finite(number(v)*number(power()));else if(take('/')){const d=number(power());if(d===0)fail('#DIV/0!');v=finite(number(v)/d)}else return v}}
  function expression():Value{let v=product();for(;;){if(take('+'))v=finite(number(v)+number(product()));else if(take('-'))v=finite(number(v)-number(product()));else return v}}
  const value=expression();space();if(pos!==source.length)fail('#FORMULA?');if(Array.isArray(value))fail('#VALUE!');return typeof value==='number'?String(Number(finite(value as number).toPrecision(15))):value as string;
 }
 try{return evaluate(raw,seen,0)}catch(error){if(error instanceof FormulaError)return error.message;throw error}
}
