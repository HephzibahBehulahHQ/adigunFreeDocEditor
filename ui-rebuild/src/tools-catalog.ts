import type {FileDoc} from './model.ts';
export const toolGroups=['PDF & Format Conversion','PDF Organization & Optimization','Security, Archives & Data Utilities','AI & Productivity Utilities'] as const;
export const toolCatalog=[
 {id:'convert',name:'Convert',group:0,color:'#4F46E5'},
 {id:'pdf-office',name:'PDF to Word / Excel / PPT',group:0,color:'#DC2626'},
 {id:'ocr',name:'Image to Text (OCR)',group:0,color:'#0891B2'},
 {id:'markdown',name:'Markdown & HTML Studio',group:0,color:'#334155'},
 {id:'merge',name:'Merge',group:1,color:'#E11D48'},
 {id:'split',name:'Split & Extract Pages',group:1,color:'#EA580C'},
 {id:'compress',name:'Compress',group:1,color:'#059669'},
 {id:'watermark',name:'Watermark & Page Numbers',group:1,color:'#7C3AED'},
 {id:'archive',name:'Unzip & Archive Manager',group:2,color:'#D97706'},
 {id:'protect',name:'Protect & Unlock PDF',group:2,color:'#BE123C'},
 {id:'sign',name:'e-Sign & Stamp',group:2,color:'#2563EB'},
 {id:'compare',name:'Compare Documents',group:2,color:'#0D9488'},
 {id:'translate',name:'Translate',group:3,color:'#6D28D9'},
 {id:'capture',name:'Screen Recorder & Screenshot',group:3,color:'#DB2777'},
 {id:'qr',name:'QR & Barcode Generator',group:3,color:'#0284C7'},
 {id:'metadata',name:'Batch Rename & Metadata Cleaner',group:3,color:'#4B5563'},
] as const;
export type ToolId=typeof toolCatalog[number]['id'];
export type ToolTab={kind:'tool';id:string;toolId:ToolId;name:string;initialPdfId?:string;initialPdfMode?:'extract'|'split'};
export type WorkspaceTab={kind:'home';id:'home'}|FileDoc|ToolTab;
export const toolCopy:Partial<Record<ToolId,{description:string;action:string}>>={qr:{description:'Create actual QR, Code 128 and EAN-13 symbols with SVG/PNG downloads and Docs insertion.',action:'Open QR & Barcode Generator'},merge:{description:'Combine actual PDF page ranges in queue order, with optional file bookmarks.',action:'Open Merge PDFs'},split:{description:'Extract selected real pages or split PDFs into valid PDF parts and a ZIP.',action:'Open Split & Extract Pages'},metadata:{description:'Preview batch names, preserve original bytes or remove supported PNG metadata, and export a real ZIP.',action:'Open Batch Rename & Metadata Cleaner'},markdown:{description:'Edit Markdown or HTML source, preview safe formatting and export editable content.',action:'Open Markdown & HTML Studio'},archive:{description:'Create ZIP files or extract and inspect archive contents in your browser.',action:'Open Archive Manager'},compare:{description:'Compare text by line or word and export a real comparison report.',action:'Open Compare Documents'}};
export const availableTool=(id:ToolId)=>Object.hasOwn(toolCopy,id);
