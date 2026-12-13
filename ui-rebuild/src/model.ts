import {isNativeSlideTextBoxes,validateSlideTextBoxDeck} from './slides-text-boxes.ts';
import type {PptxSceneText} from './pptx-scene.ts';
import {isSlideBackground,type SlideBackground} from './slides-design.ts';
import {isSlideLayout,type SlideLayout} from './slides-layout.ts';
import {isXlsxSource,type XlsxSource} from './xlsx-source.ts';
import {isDocxSource,type DocxSource} from './docx-source.ts';
import {isPptxSlideScene,isPptxScenes,type PptxSlideScene} from './pptx-scene.ts';
import {isSheetWorkbook,type SheetWorkbook} from './sheets-workbook.ts';
import type {OfficeImportInfo} from './OfficeImportNotice';
import {isPptxSource,type PptxSource} from './pptx-source.ts';
import {hasValidDocsBookmarkHtml} from './docs-bookmark-html.ts';
import {isSheetFormats,type SheetFormats} from './sheets-format.ts';
import {isSlideShapes,type SlideShape} from './slides-shapes.ts';
import {isSlideRich,slideRichText,type SlideRich} from './slides-rich.ts';
import {samplePdfSource,blankPdfSource} from './pdf-samples.ts';
import {isPdfSource,type PdfSource} from './pdf-source.ts';
import {isDocsPageLayout,type DocsPageLayout} from './docs-page-layout.ts';
export type Kind='docs'|'sheets'|'slides'|'pdf'|'ai';
export type Slide={textBoxes?:PptxSceneText[];pptxScene?:PptxSlideScene;background?:SlideBackground;layout?:SlideLayout;title:string;subtitle:string;notes:string;theme:string;titleRich?:SlideRich;subtitleRich?:SlideRich;shapes?:SlideShape[]};
export type DocxImportInfo={format:'docx';profile:'docx-subset-v1';sourceName:string;warnings:string[]};
export type ToolImportInfo={tool:'markdown';format:'markdown'|'html';sourceName:string;warnings:string[]};
export type FileDoc={id:string;name:string;kind:Kind;location:string;modified:string;size:string;starred:boolean;html:string;cells:Record<string,string>;slides:Slide[];page:number;pageLayout?:DocsPageLayout;xlsxSource?:XlsxSource;workbook?:SheetWorkbook;cellFormats?:SheetFormats;importInfo?:DocxImportInfo;toolInfo?:ToolImportInfo;officeImportInfo?:OfficeImportInfo;docxSource?:DocxSource;pptxSource?:PptxSource;pdfSource?:PdfSource};
export const meta:Record<Kind,{label:string;badge:string;color:string;ext:string}>={docs:{label:'Docs',badge:'W',color:'#2b579a',ext:'.docx'},sheets:{label:'Sheets',badge:'S',color:'#217346',ext:'.xlsx'},slides:{label:'Slides',badge:'P',color:'#d24726',ext:'.pptx'},pdf:{label:'PDF',badge:'PDF',color:'#dc2626',ext:'.pdf'},ai:{label:'AI Slides',badge:'S',color:'#7c3aed',ext:'.pptx'}};
export const letters=Array.from({length:26},(_,i)=>String.fromCharCode(65+i));
export {calculate} from './sheet-formulas.ts';

const report='<h1>Project proposal</h1><p class="lead">Cybersecurity awareness programme</p><p>November 2026</p><h2>Overview</h2><p>This proposal sets out a cybersecurity awareness programme to help staff use our systems safely and respond effectively to security risks. It focuses on three key areas: secure access, phishing awareness and incident response.</p><h2>Objectives</h2><p>The programme will:</p><ul><li>Promote secure access to company systems through strong passwords, multi-factor authentication and appropriate access controls.</li><li>Build practical phishing awareness so staff can recognise, avoid and report suspicious messages.</li><li>Ensure a clear and consistent incident response, so security issues are reported quickly and handled within the correct procedures.</li></ul><h2>Deliverables</h2><p>The key deliverables and timetable are outlined below.</p><table><tbody><tr><th>Phase</th><th>Owner</th><th>Target</th></tr><tr><td>Programme design</td><td>HR / Security Team</td><td>15 Nov 2026</td></tr><tr><td>Training roll-out</td><td>Security Team</td><td>30 Nov 2026</td></tr><tr><td>Review & reporting</td><td>HR / Security Team</td><td>15 Dec 2026</td></tr></tbody></table>';
export function makeDoc(kind:Kind,name?:string,blank=false):FileDoc{
 const cells:Record<string,string>={A1:'Item',B1:'Owner',C1:'Quantity',D1:'Unit cost',E1:'Total',A2:'Training',B2:'HR',C2:'10',D2:'250',E2:'2500',A3:'Licenses',B3:'IT',C3:'25',D3:'120',E3:'3000',A4:'Equipment',B4:'IT',C4:'8',D4:'450',E4:'3600',A5:'Workshops',B5:'Security Team',C5:'4',D5:'300',E5:'1200',A6:'Printing',B6:'Operations',C6:'500',D6:'.50',E6:'250',A7:'Support',B7:'IT',C7:'12',D7:'150',E7:'1800',A8:'Total',E8:'=SUM(E2:E7)'};
 const titles=['Cybersecurity Training','Recognise. Report. Protect.','Common threats','Our expectations','Next steps'];
 const pdfSource=kind==='pdf'?{...(blank?blankPdfSource:samplePdfSource),sourceName:name??'Untitled.pdf'}:undefined;
 return {...(pdfSource?{pdfSource}:{}),id:crypto.randomUUID(),kind,name:name??'Untitled'+meta[kind].ext,location:'Local',modified:'Just now',size:pdfSource?(Math.floor(pdfSource.data.length*3/4)-(pdfSource.data.endsWith('==')?2:pdfSource.data.endsWith('=')?1:0)).toLocaleString()+' bytes':'—',starred:false,html:kind==='pdf'?'':blank?'<p></p>':report,cells:blank?{}:cells,slides:(blank?['']:titles).map((title,i)=>({title,subtitle:blank?'':i===1?'Spot suspicious messages • Verify before you click • Report incidents early':'Cybersecurity awareness programme',notes:'',theme:'Corporate Blue'})),page:1};
}
export const ribbonTabs:Record<Kind,string[]>={docs:['Home','Insert','Page Layout','References','Review','View','Tools'],sheets:['Home','Insert','Page Layout','Formulas','Data','Review','View'],slides:['Home','Insert','Design','Transitions','Animations','Slide Show','Review','View'],pdf:['Home','Comment','Edit','Page','Protect','Convert','Tools'],ai:['Outline','Themes','Create']};
export const tools:Record<string,string[]>={Insert:['Blank Page','Page Break','Table','Picture','Shapes','Chart','Link','Bookmark','Comment','Header & Footer','Page Number','Text Box','Equation','Symbol'],'Page Layout':['Margins','Orientation','Size','Columns','Breaks','Line Numbers','Watermark','Page Color','Page Borders'],References:['Table of Contents','Add Text','Update Table','Insert Footnote','Insert Endnote','Insert Caption','Cross-reference'],Review:['Spell Check','Word Count','Translate','New Comment','Delete Comment','Track Changes','Accept','Reject'],View:['Reading View','Print Layout','Web Layout','Navigation Pane','Ruler','Gridlines','Zoom','100%','One Page','Multiple Pages'],Tools:['Find','Options','Document Properties'],Formulas:['Insert Function','AutoSum','Financial','Logical','Text','Date & Time','Math & Trig','Calculate Now'],Data:['Sort A→Z','Sort Z→A','Filter','Text to Columns','Remove Duplicates','Data Validation','Freeze Panes'],Design:['Modern Corporate','Dark Tech','Minimal Light','Coral Accent','Midnight Blue','Slide Size','Format Background'],Transitions:['None','Fade','Push','Wipe','Split','Zoom','Duration','Apply to All'],Animations:['Appear','Fade In','Fly In','Zoom','Animation Pane'],'Slide Show':['From Beginning','From Current Slide','Presenter View','Set Up Slide Show'],Comment:['Highlight','Underline','Strikethrough','Squiggly','Sticky Note','Freehand Draw','Eraser','Shapes','Stamp'],Edit:['Edit Text & Images','Add Text','Add Image','Link','Crop Page','Watermark','Header & Footer','Background'],Page:['Insert Pages','Delete Pages','Extract Pages','Split PDF','Merge PDF','Rotate Pages','Page Number'],Protect:['Encrypt with Password','Signature','Redact'],Convert:['PDF to Word','PDF to Excel','PDF to PPT','PDF to Image']};

/** Validate native preview imports before allowing them to replace any editor state. */
export function isFileDoc(value:unknown):value is FileDoc{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const v=value as Record<string,unknown>;
 const stringFields=['id','name','location','modified','size','html'];
 if(!stringFields.every(k=>typeof v[k]==='string')||typeof v.starred!=='boolean'||typeof v.kind!=='string'||!Object.hasOwn(meta,v.kind))return false;
 if(v.kind==='docs'&&!hasValidDocsBookmarkHtml(v.html as string))return false;
 if(v.officeImportInfo!==undefined){const info=v.officeImportInfo as Record<string,unknown>;if(v.kind!=='slides'||!info||typeof info!=='object'||Array.isArray(info)||info.format!=='pptx'||typeof info.sourceName!=='string'||info.sourceName.length>1024||!Array.isArray(info.warnings)||info.warnings.length>128||!info.warnings.every(w=>typeof w==='string'&&w.length<=500))return false}
 if(v.docxSource!==undefined&&(v.kind!=='docs'||!isDocxSource(v.docxSource)))return false;
 if(v.pptxSource!==undefined&&(v.kind!=='slides'||!isPptxSource(v.pptxSource)))return false;
 if(v.pdfSource!==undefined&&(v.kind!=='pdf'||!isPdfSource(v.pdfSource)))return false;
 if(v.xlsxSource!==undefined&&(v.kind!=='sheets'||!isXlsxSource(v.xlsxSource)))return false;
 if(v.workbook!==undefined){if(v.kind!=='sheets'||!isSheetWorkbook(v.workbook))return false;const sheet=v.workbook.worksheets[v.workbook.activeSheet];if(!v.cells||typeof v.cells!=='object'||Array.isArray(v.cells)||Object.keys(v.cells).length!==Object.keys(sheet.cells).length||!Object.entries(sheet.cells).every(([key,value])=>(v.cells as Record<string,unknown>)[key]===value))return false;const formats=(v.cellFormats??{}) as Record<string,Record<string,unknown>>;if(Object.keys(formats).length!==Object.keys(sheet.cellFormats).length||!Object.entries(sheet.cellFormats).every(([key,format])=>formats[key]&&Object.keys(formats[key]).length===Object.keys(format).length&&Object.entries(format).every(([property,value])=>formats[key][property]===value)))return false}
 if(v.cellFormats!==undefined&&(v.kind!=='sheets'||!isSheetFormats(v.cellFormats)))return false;
 if(v.pageLayout!==undefined&&(v.kind!=='docs'||!isDocsPageLayout(v.pageLayout)))return false;
 if(v.importInfo!==undefined){const info=v.importInfo as Record<string,unknown>;if(v.kind!=='docs'||!info||typeof info!=='object'||Array.isArray(info)||info.format!=='docx'||info.profile!=='docx-subset-v1'||typeof info.sourceName!=='string'||info.sourceName.length>1024||!Array.isArray(info.warnings)||info.warnings.length>64||!info.warnings.every(warning=>typeof warning==='string'&&warning.length<=500))return false}
 if(v.toolInfo!==undefined){const info=v.toolInfo as Record<string,unknown>;if(v.kind!=='docs'||!info||typeof info!=='object'||Array.isArray(info)||info.tool!=='markdown'||!['markdown','html'].includes(String(info.format))||typeof info.sourceName!=='string'||info.sourceName.length>1024||!Array.isArray(info.warnings)||info.warnings.length>128||!info.warnings.every(warning=>typeof warning==='string'&&warning.length<=500))return false}
 if(!Number.isInteger(v.page)||Number(v.page)<1||(v.pdfSource!==undefined&&Number(v.page)>(v.pdfSource as PdfSource).pageCount))return false;
 if(!v.cells||typeof v.cells!=='object'||Array.isArray(v.cells)||!Object.values(v.cells).every(x=>typeof x==='string'))return false;
 if(Array.isArray(v.slides)){if(!validateSlideTextBoxDeck(v.slides))return false;const scenes=v.slides.flatMap(s=>s?.pptxScene?[s.pptxScene]:[]);if(scenes.length&&!isPptxScenes(scenes))return false}
 return Array.isArray(v.slides)&&v.slides.length>0&&v.slides.every(s=>s&&typeof s==='object'&&['title','subtitle','notes','theme'].every(k=>typeof s[k]==='string')&&(s.pptxScene===undefined||isPptxSlideScene(s.pptxScene)&&s.background===undefined&&s.layout===undefined)&&(s.background===undefined||isSlideBackground(s.background))&&(s.layout===undefined||isSlideLayout(s.layout))&&(s.shapes===undefined||isSlideShapes(s.shapes))&&(s.textBoxes===undefined||!s.pptxScene&&isNativeSlideTextBoxes(s.textBoxes))&&(['title','subtitle'] as const).every(k=>s[k+'Rich']===undefined||(isSlideRich(s[k+'Rich'])&&slideRichText(s[k+'Rich'])===s[k])));
}
