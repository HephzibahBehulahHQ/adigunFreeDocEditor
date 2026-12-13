import {sheetRowAddressSource,sheetStorageLimits} from './sheets-limits.ts';
/** Syntax only: both IF branches must parse before any workbook value is read. */
export type TypedSheetExpression=
 | {kind:'literal';value:number|string|boolean}
 | {kind:'error';code:string}
 | {kind:'reference';sheet?:string;start:string;end?:string}
 | {kind:'name';name:string}
 | {kind:'call';name:string;args:TypedSheetExpression[]}
 | {kind:'unary';operator:'+'|'-'|'%';value:TypedSheetExpression}
 | {kind:'chain';values:TypedSheetExpression[];operators:string[]}
 | {kind:'comparison';left:TypedSheetExpression;operator:string;right:TypedSheetExpression};
export function parseTypedSheetExpression(source:string,spend:()=>void,unsupported:()=>never):TypedSheetExpression{
 if(!source.startsWith('=')||source.length>sheetStorageLimits.formulaUnits)unsupported();let position=1,depth=0;
 const space=()=>{while(position<source.length&&/\s/.test(source[position]))position++};
 const take=(token:string)=>{space();if(source.slice(position,position+token.length)!==token)return false;position+=token.length;return true};
 function reference(sheet?:string):TypedSheetExpression|undefined{
  space();const first=new RegExp('^\\$?([A-Z])\\$?('+sheetRowAddressSource+')(?![A-Za-z0-9_])','i').exec(source.slice(position));if(!first)return;position+=first[0].length;
  const start=first[1].toUpperCase()+first[2];if(!take(':'))return {kind:'reference',sheet,start};space();
  const last=new RegExp('^\\$?([A-Z])\\$?('+sheetRowAddressSource+')(?![A-Za-z0-9_])','i').exec(source.slice(position));if(!last)return unsupported();position+=last[0].length;
  return {kind:'reference',sheet,start,end:last[1].toUpperCase()+last[2]};
 }
 function primary():TypedSheetExpression{
  spend();if(++depth>64)unsupported();try{
   space();if(take('(')){const value=expression();if(!take(')'))unsupported();return value}
   if(source[position]==='"'){
    position++;let text='';while(position<source.length){const char=source[position++];if(char==='"'){if(source[position]==='"'){text+='"';position++;continue}return {kind:'literal',value:text}}text+=char}return unsupported();
   }
   const error=/^#(?:DIV\/0!|VALUE!|REF!|NUM!|NAME\?|N\/A|NULL!|SPILL!|CALC!)(?![A-Za-z0-9_])/i.exec(source.slice(position));
   if(error){position+=error[0].length;return {kind:'error',code:error[0].toUpperCase()}}
   const numeric=/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(source.slice(position));
   if(numeric){position+=numeric[0].length;return {kind:'literal',value:Number(numeric[0])}}
   const prefix=/^(?:'((?:[^']|'')+)'|([A-Za-z_][A-Za-z0-9_.]*))!/.exec(source.slice(position));
   if(prefix){position+=prefix[0].length;return reference(prefix[1]?.replace(/''/g,"'")??prefix[2])??unsupported()}
   const ref=reference();if(ref)return ref;
   const identifier=/^[A-Za-z_][A-Za-z0-9_.]*/.exec(source.slice(position));if(!identifier)return unsupported();position+=identifier[0].length;
   const name=identifier[0].toUpperCase();space();if((name==='TRUE'||name==='FALSE')&&source[position]!=='(')return {kind:'literal',value:name==='TRUE'};
   if(!take('('))return {kind:'name',name};
   const args:TypedSheetExpression[]=[];if(!take(')')){do{args.push(expression())}while(take(','));if(!take(')'))unsupported()}
   return {kind:'call',name,args};
  }finally{depth--}
 }
 function unary():TypedSheetExpression{
  if(take('+')||take('-')){const operator=source[position-1] as '+'|'-';if(++depth>64)unsupported();try{return {kind:'unary',operator,value:unary()}}finally{depth--}}
  let value=primary();while(take('%')){spend();value={kind:'unary',operator:'%',value}}return value;
 }
 function chain(next:()=>TypedSheetExpression,operators:readonly string[]):TypedSheetExpression{
  const values=[next()],taken:string[]=[];for(;;){const operator=operators.find(take);if(!operator)break;spend();taken.push(operator);values.push(next())}return taken.length?{kind:'chain',values,operators:taken}:values[0];
 }
 // Keep the existing typed evaluator's power associativity and arithmetic coercions.
 const power=()=>chain(unary,['^']),product=()=>chain(power,['*','/']),sum=()=>chain(product,['+','-']);
 function expression():TypedSheetExpression{
  const left=sum(),operator=['<=','>=','<>','=','<','>'].find(take);return operator?{kind:'comparison',left,operator,right:sum()}:left;
 }
 const result=expression();space();if(position!==source.length)unsupported();return result;
}
