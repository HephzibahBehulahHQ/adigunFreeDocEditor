declare module 'jsbarcode' {
 type Encoding={data:string;text:string;options:{height:number}};
 const barcode:(target:{encodings?:Encoding[]},value:string,options:{format:'CODE128'|'EAN13';displayValue:boolean;margin:number;width:number;height:number})=>void;
 export default barcode;
}
