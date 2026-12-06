import type {PdfSource} from './pdf-source.ts';import type {PdfTextMarkupCommand,PdfTextRect} from './pdf-text-markup.ts';
export type PdfTextSelectionActions={documentId:string;source:PdfSource;capture:()=>boolean;apply:(command:PdfTextMarkupCommand,prepared?:boolean)=>boolean};
/** Client selection geometry is clipped to the actual rendered page before inverse viewport mapping. */
export function selectedPdfTextRects(layer:HTMLElement,canvas:HTMLCanvasElement,viewport:{convertToPdfPoint:(x:number,y:number)=>number[];width:number;height:number}):PdfTextRect[]|undefined{
 const selection=window.getSelection();if(!selection||selection.rangeCount!==1||selection.isCollapsed||!selection.toString().trim()||!selection.anchorNode||!selection.focusNode||!layer.contains(selection.anchorNode)||!layer.contains(selection.focusNode))return;
 const bounds=canvas.getBoundingClientRect();if(bounds.width<=0||bounds.height<=0)return;
 const raw=Array.from(selection.getRangeAt(0).getClientRects());if(raw.length>400)throw Error('Select up to 100 text regions at a time.');
 const rects:PdfTextRect[]=[],seen=new Set<string>();
 for(const rect of raw){const left=Math.max(bounds.left,rect.left),top=Math.max(bounds.top,rect.top),right=Math.min(bounds.right,rect.right),bottom=Math.min(bounds.bottom,rect.bottom);if(right-left<.5||bottom-top<.5)continue;
  const a=viewport.convertToPdfPoint((left-bounds.left)*viewport.width/bounds.width,(top-bounds.top)*viewport.height/bounds.height),b=viewport.convertToPdfPoint((right-bounds.left)*viewport.width/bounds.width,(bottom-bounds.top)*viewport.height/bounds.height),mapped:PdfTextRect=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],key=mapped.map(value=>value.toFixed(3)).join(',');if(!seen.has(key)){seen.add(key);const contains=(a:PdfTextRect,b:PdfTextRect)=>a[0]<=b[0]+.001&&a[1]<=b[1]+.001&&a[2]>=b[2]-.001&&a[3]>=b[3]-.001;if(rects.some(existing=>contains(existing,mapped)))continue;for(let index=rects.length-1;index>=0;index--)if(contains(mapped,rects[index]))rects.splice(index,1);rects.push(mapped)}
 }
 if(rects.length>100)throw Error('Select up to 100 text regions at a time.');return rects.length?rects:undefined;
}
