import type {PdfSource} from './pdf-source.ts';
export type PdfOvalIdentity={source:PdfSource;documentId:string;page:number;zoom:number;rotation:number;accessKey?:string;color:string;kind?:string;blocked:boolean};
/** Own busy notification is permitted only for the exact pending operation. Access stays current. */
export function canCommitPdfOval(snapshot:PdfOvalIdentity,latest:PdfOvalIdentity,generation:number,currentGeneration:number,alive:boolean,allowed:((ownsPending:boolean)=>boolean)|undefined,ownsPending=false){return alive&&generation===currentGeneration&&snapshot.source===latest.source&&snapshot.documentId===latest.documentId&&snapshot.page===latest.page&&snapshot.zoom===latest.zoom&&snapshot.rotation===latest.rotation&&snapshot.accessKey!==undefined&&snapshot.accessKey===latest.accessKey&&snapshot.color===latest.color&&latest.kind==='oval'&&(!latest.blocked||ownsPending)&&!!allowed&&allowed(ownsPending);}
/** Four bounded cubic segments paint an unfilled ellipse inside its annotation rectangle. */
export function pdfOvalAppearance(width:number,height:number){
 const stroke=Math.min(2,width*.25,height*.25),cx=width/2,cy=height/2,rx=(width-stroke)/2,ry=(height-stroke)/2,k=.552284749831,n=(value:number)=>value.toFixed(6);
 const points=[[cx+rx,cy+k*ry,cx+k*rx,cy+ry,cx,cy+ry],[cx-k*rx,cy+ry,cx-rx,cy+k*ry,cx-rx,cy],[cx-rx,cy-k*ry,cx-k*rx,cy-ry,cx,cy-ry],[cx+k*rx,cy-ry,cx+rx,cy-k*ry,cx+rx,cy]];
 return{stroke,commands:`${n(stroke)} w ${n(cx+rx)} ${n(cy)} m\n`+points.map(point=>point.map(n).join(' ')+' c').join('\n')+'\nh S'};
}
