import {validDocsBookmarkName} from './docs-bookmarks.ts';
import {inspectPng} from './tool-metadata.ts';
import {readDocsPageLayout} from './docs-page-history.ts';
import {pageSectionXml,pageDimensions,defaultDocsPageLayout,type DocsPageLayout} from './docs-page-layout.ts';
import type {Editor,JSONContent} from '@tiptap/core';
import {zipSync,strToU8} from 'fflate';
import {spacingPoints} from './docs-spacing.ts';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const esc=(value:unknown)=>{const text=String(value??'');if(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(text)||Array.from(text).some(char=>{const code=char.codePointAt(0)!;return code>=0xD800&&code<=0xDFFF}))throw Error('DOCX export found text that XML cannot represent. Use a native copy.');return text.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]!));};
const xml=(body:string)=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+body;
const supported=new Set(['doc','paragraph','heading','text','hardBreak','pageBreak','bulletList','orderedList','listItem','table','tableRow','tableCell','tableHeader','image','docsBookmark']);
const colourCache=new Map<string,string>();
function colour(value:string):string{
 if(colourCache.has(value))return colourCache.get(value)!;
 const element=document.createElement('span');element.style.color=value;
 if(!element.style.color||/var\(|inherit|currentcolor|initial|unset/i.test(value))throw Error('DOCX export cannot resolve colour '+value+'. Use a native copy to preserve it.');
 document.body.appendChild(element);const computed=getComputedStyle(element).color;element.remove();
 const match=/^rgba?\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/.exec(computed);
 if(!match||(match[4]!==undefined&&Number(match[4])!==1))throw Error('DOCX export does not support this colour or transparency: '+value);
 const hex=match.slice(1,4).map(part=>Number(part).toString(16).padStart(2,'0')).join('').toUpperCase();colourCache.set(value,hex);return hex;
}
function points(value:unknown,label:string){
 const raw=String(value),match=/^(\d+(?:\.\d+)?)(pt|px)?$/i.exec(raw);
 if(!match)throw Error('DOCX export cannot preserve '+label+' '+raw+'. Use a native copy.');
 const result=Number(match[1])*(match[2]?.toLowerCase()==='px'?.75:1);
 if(!Number.isFinite(result)||result<0||result>600)throw Error('Unsupported '+label+' value.');return result;
}
function validate(node:JSONContent,depth=0){
 if(!supported.has(node.type??''))throw Error('DOCX export does not yet support '+node.type+'. Save a native copy to preserve all content.');
 if(node.type==='orderedList'&&node.attrs?.type&&!['1','a','A','i','I'].includes(node.attrs.type))throw Error('DOCX export cannot preserve this list marker type.');
 if((node.type==='orderedList'||node.type==='bulletList')&&depth>=9)throw Error('DOCX supports at most nine list levels in this export.');
 if(['tableCell','tableHeader'].includes(node.type??'')&&(Number(node.attrs?.colspan??1)!==1||Number(node.attrs?.rowspan??1)!==1))throw Error('DOCX export does not yet support merged table cells. Use a native copy.');
 if(node.type==='listItem'&&((node.content?.[0]?.type!=='paragraph')||node.content.slice(1).some(child=>!['orderedList','bulletList'].includes(child.type??''))))throw Error('DOCX export requires one paragraph per list item, followed only by nested lists.');
 for(const mark of node.marks??[])if(!['bold','italic','underline','strike','subscript','superscript','textStyle','highlight','link','code'].includes(mark.type))throw Error('Unsupported DOCX text mark: '+mark.type);
 for(const child of node.content??[])validate(child,depth+(node.type==='orderedList'||node.type==='bulletList'?1:0));
}
function themeSpacing(id:unknown){
 const key=String(id);if(key==='NoSpacing')return '<w:spacing w:before="0" w:after="0"/>';
 const values=key==='Title'?[0,60,288]:key==='Subtitle'||key==='Lead'?[0,135,360]:key.startsWith('Heading')?[key==='Heading1'||key==='Heading2'?375:300,120,key==='Heading1'?288:312]:[135,135,360];
 return `<w:spacing w:before="${values[0]}" w:after="${values[1]}" w:line="${values[2]}" w:lineRule="auto"/>`;
}
const themeStyles=`<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="21"/></w:rPr></w:rPrDefault></w:docDefaults>`+
 [['Normal','Normal',21,'000000',false],['NoSpacing','No Spacing',21,'000000',false],['Title','Title',46.5,'164B91',true],['Subtitle','Subtitle',24,'5A6576',false],['Lead','Lead',24,'5A6576',false],...[1,2,3,4,5,6].map(level=>['Heading'+level,'Heading '+level,level===1?46.5:level===2?30:24,'164B91',true])].map(([id,name,size,fill,bold])=>`<w:style w:type="paragraph" w:styleId="${id}"${id==='Normal'?' w:default="1"':''}><w:name w:val="${name}"/>${id==='Normal'?'':'<w:basedOn w:val="Normal"/>'}<w:pPr>${themeSpacing(id)}${String(id).startsWith('Heading')?`<w:outlineLvl w:val="${Number(String(id).slice(7))-1}"/>`:''}</w:pPr><w:rPr><w:sz w:val="${Math.round(Number(size))}"/><w:color w:val="${fill}"/>${bold?'<w:b/>':''}</w:rPr></w:style>`).join('');
/** Real OOXML package for an explicit subset. Unsupported nodes fail before any
 * download is created; native project saves remain the full-fidelity path. */
export function exportDocsDocx(editor:Editor,layout?:DocsPageLayout):Uint8Array{
 const doc=editor.getJSON();validate(doc);
 const bookmarks=new Map<string,number>(),bookmarkCases=new Set<string>();
 const scan=(node:JSONContent)=>{if(node.type==='docsBookmark'){const name=node.attrs?.name;if(!validDocsBookmarkName(name)||bookmarkCases.has(name.toLowerCase())||bookmarks.size>=1000)throw Error('DOCX export requires unique valid bookmark names (maximum 1,000).');bookmarkCases.add(name.toLowerCase());bookmarks.set(name,bookmarks.size)}for(const child of node.content??[])scan(child)};scan(doc);
 const relationships:string[]=[],numbers:string[]=[],abstractNumbers:string[]=[],media:Record<string,Uint8Array>=Object.create(null);let nextNumber=1,imageCount=0,imageBytes=0;
 const resolvedLayout=layout??(editor.state?readDocsPageLayout(editor):undefined)??defaultDocsPageLayout;pageSectionXml(resolvedLayout);const dimensions=pageDimensions(resolvedLayout);
 function image(node:JSONContent){const source=String(node.attrs?.src??''),match=/^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(source);if(!match||match[1].length>Math.ceil(8*1024*1024/3)*4)throw Error('DOCX image export supports embedded PNG images up to 8 MiB. Use a native copy for other image types.');let bytes:Uint8Array;try{bytes=Uint8Array.from(atob(match[1]),char=>char.charCodeAt(0));inspectPng(bytes)}catch{throw Error('DOCX image contains invalid or unsupported PNG data.');}if(++imageCount>32||(imageBytes+=bytes.length)>16*1024*1024)throw Error('DOCX PNG media exceeds 32 images or 16 MiB.');const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),width=view.getUint32(16),height=view.getUint32(20),scale=Math.min(1,(dimensions.width-resolvedLayout.margins.left-resolvedLayout.margins.right)/25.4*96/width,(dimensions.height-resolvedLayout.margins.top-resolvedLayout.margins.bottom)/25.4*96/height),cx=Math.max(1,Math.round(width*scale*9525)),cy=Math.max(1,Math.round(height*scale*9525)),id='rId'+(relationships.length+3),part='image'+imageCount+'.png';media['word/media/'+part]=bytes;relationships.push('<Relationship Id="'+id+'" Type="'+R+'/image" Target="media/'+part+'"/>');return '<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+imageCount+'" name="Image '+imageCount+'" descr="'+esc(node.attrs?.alt??'')+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="'+imageCount+'" name="'+part+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';}
 function run(node:JSONContent,header=false):string{
  if(node.type==='docsBookmark'){const name=String(node.attrs?.name),id=bookmarks.get(name)!;return `<w:bookmarkStart w:id="${id}" w:name="${esc(name)}"/><w:bookmarkEnd w:id="${id}"/>`;}
  if(node.type==='hardBreak')return '<w:r><w:br/></w:r>';
  if(node.type!=='text')throw Error('Unsupported inline DOCX content.');
  if(node.marks?.some(mark=>mark.type==='superscript')&&node.marks.some(mark=>mark.type==='subscript'))throw Error('Choose either Superscript or Subscript for this text before exporting Word. A native copy retains both.');
  const properties:Record<string,string>={};if(header)properties.b='<w:b/>';const property=(xml:string)=>{properties[/^<w:([^\s/>]+)/.exec(xml)![1]]=xml};let href:string|undefined,background:string|undefined,highlight:string|undefined;
  for(const mark of node.marks??[]){const attrs=mark.attrs??{};
   if(mark.type==='bold')property('<w:b/>');if(mark.type==='italic')property('<w:i/>');if(mark.type==='underline')property('<w:u w:val="single"/>');if(mark.type==='strike')property('<w:strike/>');
   if(mark.type==='subscript'||mark.type==='superscript')property(`<w:vertAlign w:val="${mark.type}"/>`);
   if(mark.type==='code')property('<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>');
   if(mark.type==='link'){href=String(attrs.href??'');if(!/^(https?:\/\/|mailto:|tel:)/i.test(href)&&!(href.startsWith('#')&&bookmarks.has(href.slice(1))))throw Error('DOCX export does not support this link target.');}
   if(mark.type==='textStyle'){
    if(attrs.fontFamily){const match=/^\s*(?:"([^"]*)"|'([^']*)'|([^,]*))/.exec(String(attrs.fontFamily)),font=(match?.[1]??match?.[2]??match?.[3]??'').trim();if(!font||font.includes('\\'))throw Error('DOCX export cannot preserve this font-family syntax. Use a native copy.');property(`<w:rFonts w:ascii="${esc(font)}" w:hAnsi="${esc(font)}"/>`);}
    if(attrs.fontSize){const size=Math.round(points(attrs.fontSize,'font size')*2);if(size<1)throw Error('DOCX font size must be at least half a point.');property(`<w:sz w:val="${size}"/>`);}
    if(attrs.color)property(`<w:color w:val="${colour(attrs.color)}"/>`);
    if(attrs.backgroundColor){const fill=colour(attrs.backgroundColor);if(background&&background!==fill)throw Error('DOCX export cannot preserve overlapping run backgrounds.');background=fill;}
    if(attrs.fontWeight==='700')property('<w:b/>');
    if(attrs.fontStyle==='italic')property('<w:i/>');
    if(attrs.fontStyle==='normal'){if(node.marks?.some(mark=>mark.type==='italic'))throw Error('DOCX export cannot resolve conflicting italic overrides.');property('<w:i w:val="0"/>');}
    if(attrs.fontWeight==='400'){if(node.marks?.some(mark=>mark.type==='bold'))throw Error('DOCX export cannot resolve conflicting bold overrides.');property('<w:b w:val="0"/>');}
    if(attrs.lineHeight)throw Error('DOCX export cannot preserve inline line heights. Set paragraph spacing or use a native copy.');
   }
   if(mark.type==='highlight'){
    highlight=colour(attrs.color??'#ffff00');
   }
  }
  if(background&&highlight&&background!==highlight)throw Error('DOCX export cannot preserve overlapping run backgrounds.');
  const highlightNames:Record<string,string>={FFFF00:'yellow','00FF00':'green','00FFFF':'cyan',FF00FF:'magenta','0000FF':'blue',FF0000:'red','000080':'darkBlue','008080':'darkCyan','008000':'darkGreen','800080':'darkMagenta','800000':'darkRed','808000':'darkYellow','808080':'darkGray',C0C0C0:'lightGray','000000':'black',FFFFFF:'white'};
  if(highlight){if(highlightNames[highlight])property(`<w:highlight w:val="${highlightNames[highlight]}"/>`);else background=highlight}
  if(background)property(`<w:shd w:val="clear" w:fill="${background}"/>`);
  const text=String(node.text??'').replace(/\r\n?/g,'\n').split(/([\n\t])/).map(part=>part==='\n'?'<w:br/>':part==='\t'?'<w:tab/>':`<w:t xml:space="preserve">${esc(part)}</w:t>`).join('');
  const content=`<w:r><w:rPr>${['rFonts','b','i','strike','color','sz','highlight','u','shd','vertAlign'].map(key=>properties[key]??'').join('')}</w:rPr>${text}</w:r>`;
  if(!href)return content;
  if(href.startsWith('#'))return `<w:hyperlink w:anchor="${esc(href.slice(1))}" w:history="1">${content}</w:hyperlink>`;
  const id='rId'+(relationships.length+3);relationships.push(`<Relationship Id="${id}" Type="${R}/hyperlink" Target="${esc(href)}" TargetMode="External"/>`);return `<w:hyperlink r:id="${id}">${content}</w:hyperlink>`;
 }
 function paragraph(node:JSONContent,num?:{id:number;level:number},header=false,inheritedAlign?:string){
  const attrs=node.attrs??{},name=attrs.docStyle??(node.type==='heading'?'Heading '+attrs.level:attrs.class==='lead'?'Lead':'Normal');
  const style=String(name).replace(/ /g,'');if(!['Normal','NoSpacing','Title','Subtitle','Lead',...Array.from({length:6},(_,i)=>'Heading'+(i+1))].includes(style))throw Error('Unsupported paragraph style: '+name);
  const properties:Record<string,string>={pStyle:`<w:pStyle w:val="${style}"/>`};const property=(xml:string)=>{properties[/^<w:([^\s/>]+)/.exec(xml)![1]]=xml};
  if(num)property(`<w:numPr><w:ilvl w:val="${num.level}"/><w:numId w:val="${num.id}"/></w:numPr>`);
  const align=attrs.textAlign||inheritedAlign;if(align)property(`<w:jc w:val="${align==='justify'?'both':esc(align)}"/>`);
  if(attrs.indent)property(`<w:ind w:left="${Math.round(Number(attrs.indent)*15+(num?720*(num.level+1):0))}"/>`);
  const spacing:string[]=[];
  if(attrs.spacingBefore!==null&&attrs.spacingBefore!==undefined)spacing.push(`w:before="${Math.round(Number(attrs.spacingBefore)*20)}"`);
  if(attrs.spacingAfter!==null&&attrs.spacingAfter!==undefined)spacing.push(`w:after="${Math.round(Number(attrs.spacingAfter)*20)}"`);
  if(attrs.lineHeight){const raw=String(attrs.lineHeight);let line:number,rule:string;
   if(/^\d+(\.\d+)?%?$/.test(raw)){line=Math.round(Number(raw.replace('%',''))*(raw.endsWith('%')?2.4:240));rule='auto'}
   else{line=Math.round(points(raw,'line height')*20);rule='exact'}
   if(!Number.isFinite(line)||line<1||line>32767)throw Error('DOCX export cannot preserve this line height.');spacing.push(`w:line="${line}" w:lineRule="${rule}"`);
  }
  if(spacing.length)property(`<w:spacing ${spacing.join(' ')}/>`);
  if(attrs.backgroundColor)property(`<w:shd w:val="clear" w:fill="${colour(attrs.backgroundColor)}"/>`);
  let borders='';for(const edge of ['Top','Left','Bottom','Right'])if(attrs['border'+edge]){
   const css=document.createElement('span').style;css.borderTop=attrs['border'+edge];const kind=css.borderTopStyle;
   if(kind==='none'||kind==='hidden'){borders+=`<w:${edge.toLowerCase()} w:val="nil"/>`;continue;}
   if(!['solid','dashed','dotted','double'].includes(kind))throw Error('Unsupported DOCX border style.');
   borders+=`<w:${edge.toLowerCase()} w:val="${kind==='solid'?'single':kind}" w:sz="${Math.round(points(css.borderTopWidth,'border width')*8)}" w:color="${colour(css.borderTopColor||'#000000')}"/>`;
  }
  if(borders)property(`<w:pBdr>${borders}</w:pBdr>`);
  const inherited=Object.fromEntries(['fontFamily','fontSize','color'].filter(key=>attrs[key]).map(key=>[key,attrs[key]]));
  return `<w:p><w:pPr>${['pStyle','numPr','pBdr','shd','spacing','ind','jc'].map(key=>properties[key]??'').join('')}</w:pPr>${(node.content??[]).map(child=>run(Object.keys(inherited).length&&child.type==='text'?{...child,marks:[{type:'textStyle',attrs:inherited},...(child.marks??[])]}:child,header)).join('')}</w:p>`;
 }
 function block(node:JSONContent,level=0,inheritedAlign?:string):string{
  if(node.type==='image')return image(node);
  if(node.type==='paragraph'||node.type==='heading')return paragraph(node,undefined,false,inheritedAlign);
  if(node.type==='pageBreak')return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  if(node.type==='orderedList'||node.type==='bulletList'){
   const id=nextNumber++,bullet=node.type==='bulletList',start=Number(node.attrs?.start??1),format=({'1':'decimal',a:'lowerLetter',A:'upperLetter',i:'lowerRoman',I:'upperRoman'} as Record<string,string>)[node.attrs?.type??'1'];
   if(!Number.isInteger(start)||start<1||start>2147483647)throw Error('Unsupported list start.');
   abstractNumbers.push(`<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="multilevel"/>${Array.from({length:9},(_,i)=>`<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${bullet?'bullet':format}"/><w:lvlText w:val="${bullet?['•','○','▪'][i%3]:'%'+(i+1)+'.'}"/><w:pPr><w:tabs><w:tab w:val="num" w:pos="${720*(i+1)}"/></w:tabs><w:ind w:left="${720*(i+1)}" w:hanging="360"/></w:pPr></w:lvl>`).join('')}</w:abstractNum>`);numbers.push(`<w:num w:numId="${id}"><w:abstractNumId w:val="${id}"/><w:lvlOverride w:ilvl="${level}"><w:startOverride w:val="${start}"/></w:lvlOverride></w:num>`);
   return (node.content??[]).map(item=>paragraph(item.content![0],{id,level},false,inheritedAlign)+item.content!.slice(1).map(child=>block(child,level+1,inheritedAlign)).join('')).join('');
  }
  if(node.type==='table'){
   const rows=node.content??[],columns=rows[0]?.content?.length??0;if(!columns||columns>63||rows.some(row=>row.content?.length!==columns))throw Error('Unsupported irregular table.');
   const widths=rows[0].content!.map(cell=>Number(cell.attrs?.colwidth?.[0])>0?Math.round(Number(cell.attrs!.colwidth[0])*15):Math.floor(9566/columns));
   if(widths.some(width=>!Number.isFinite(width)||width<1)||widths.reduce((sum,width)=>sum+width,0)>31680)throw Error('Unsupported DOCX table width.');
   return `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((sum,width)=>sum+width,0)}" w:type="dxa"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(edge=>`<w:${edge} w:val="single" w:sz="6" w:color="D7E0ED"/>`).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${widths.map(width=>`<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${rows.map((row,index)=>`<w:tr>${index===0&&row.content!.every(cell=>cell.type==='tableHeader')?'<w:trPr><w:tblHeader/></w:trPr>':''}${row.content!.map((cell,column)=>`<w:tc><w:tcPr><w:tcW w:w="${widths[column]}" w:type="dxa"/></w:tcPr>${(cell.content??[]).map(child=>child.type==='paragraph'||child.type==='heading'?paragraph(child,undefined,cell.type==='tableHeader',cell.attrs?.align??inheritedAlign):block(child,0,cell.attrs?.align??inheritedAlign)).join('')||'<w:p/>'}${cell.content?.at(-1)?.type==='table'?'<w:p/>':''}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
  }
  throw Error('Unsupported DOCX block: '+node.type);
 }
 const body=(doc.content??[]).map(node=>block(node)).join('');
 const parts:Record<string,string>={
  '[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>'),
  '_rels/.rels':xml(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`),
  'word/document.xml':xml(`<w:document xmlns:w="${W}" xmlns:r="${R}">${resolvedLayout.pageColor?`<w:background w:color="${resolvedLayout.pageColor.slice(1).toUpperCase()}"/>`:''}<w:body>${body}${pageSectionXml(layout??readDocsPageLayout(editor))}</w:body></w:document>`),
  'word/styles.xml':xml(`<w:styles xmlns:w="${W}">${themeStyles}</w:styles>`),
  'word/numbering.xml':xml(`<w:numbering xmlns:w="${W}">${abstractNumbers.join('')}${numbers.join('')}</w:numbering>`),
  'word/_rels/document.xml.rels':xml(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${R}/numbering" Target="numbering.xml"/>${relationships.join('')}</Relationships>`),
 };
 return zipSync({...Object.fromEntries(Object.entries(parts).map(([name,value])=>[name,strToU8(value)])),...media},{level:6});
}
