export const paperSizes={A4:[210,297],Letter:[215.9,279.4],A3:[297,420]} as const;
export type DocsPageLayout={size:keyof typeof paperSizes;orientation:'Portrait'|'Landscape';margins:{top:number;right:number;bottom:number;left:number};pageColor?:string};
export const marginPresets={Normal:{top:25.4,right:25.4,bottom:25.4,left:25.4},Narrow:{top:12.7,right:12.7,bottom:12.7,left:12.7},Moderate:{top:25.4,right:19.05,bottom:25.4,left:19.05},Wide:{top:25.4,right:50.8,bottom:25.4,left:50.8}} as const;
// Preserve the original rebuild canvas/export geometry for older native files.
export const defaultDocsPageLayout:DocsPageLayout={size:'A4',orientation:'Portrait',margins:{top:19.05,right:20.6375,bottom:19.05,left:20.6375}};
export function pageDimensions(layout:DocsPageLayout){const [short,long]=paperSizes[layout.size];return layout.orientation==='Portrait'?{width:short,height:long}:{width:long,height:short}}
export function isDocsPageLayout(value:unknown):value is DocsPageLayout{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;const v=value as DocsPageLayout;
 if(v.pageColor!==undefined&&(typeof v.pageColor!=='string'||!/^#[0-9a-f]{6}$/i.test(v.pageColor)))return false;
 if(!Object.hasOwn(paperSizes,v.size)||!['Portrait','Landscape'].includes(v.orientation)||!v.margins||typeof v.margins!=='object'||Array.isArray(v.margins))return false;
 if(!['top','right','bottom','left'].every(key=>{const n=v.margins[key as keyof typeof v.margins];return typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100}))return false;
 const {width,height}=pageDimensions(v);return width-v.margins.left-v.margins.right>=20&&height-v.margins.top-v.margins.bottom>=20;
}
export function pageLayoutStyle(layout:DocsPageLayout){const {width,height}=pageDimensions(layout),m=layout.margins;return {width:width+'mm',minHeight:height+'mm',padding:`${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm`,'--docs-content-height':height-m.top-m.bottom+'mm','--docs-page-color':layout.pageColor??'#FFFFFF'}}
export function pageSectionXml(layout:DocsPageLayout=defaultDocsPageLayout){if(!isDocsPageLayout(layout))throw Error('Unsupported or invalid Docs page layout.');const {width,height}=pageDimensions(layout),twips=(mm:number)=>Math.round(mm/25.4*1440),m=layout.margins;return `<w:sectPr><w:pgSz w:w="${twips(width)}" w:h="${twips(height)}"${layout.orientation==='Landscape'?' w:orient="landscape"':''}/><w:pgMar w:top="${twips(m.top)}" w:right="${twips(m.right)}" w:bottom="${twips(m.bottom)}" w:left="${twips(m.left)}" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>`}
