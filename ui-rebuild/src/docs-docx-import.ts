import {inspectPng} from './tool-metadata.ts';
import {validDocsBookmarkName} from './docs-bookmarks.ts';
import {paperSizes,defaultDocsPageLayout,isDocsPageLayout,type DocsPageLayout} from './docs-page-layout.ts';
import {OfficeZipPackage,officeZipLimits} from './office-package.ts';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',P='http://schemas.openxmlformats.org/package/2006/relationships',C='http://schemas.openxmlformats.org/package/2006/content-types',A='http://schemas.openxmlformats.org/drawingml/2006/main';
export type DocxImportResult={html:string;warnings:string[];pageLayout?:DocsPageLayout};
type Relation={type:string;target:string;external:boolean};
const children=(element:Element|undefined|null,name?:string,namespace=W)=>element?[...element.children].filter(child=>child.namespaceURI===namespace&&(!name||child.localName===name)):[];
const child=(element:Element|undefined|null,name:string,namespace=W)=>children(element,name,namespace)[0];
const value=(element:Element|undefined|null,name='val')=>element?.getAttributeNS(W,name)??undefined;
function partTarget(source:string,target:string){
 if(!target||/^[a-z][a-z\d+.-]*:|^\/\//i.test(target)||/%2f|%5c/i.test(target))throw Error('Unsupported Office package relationship target.');
 const url=new URL(target,'https://office.invalid/'+source);if(url.origin!=='https://office.invalid'||url.search||url.hash)throw Error('Unsupported Office package relationship target.');
 const path=decodeURIComponent(url.pathname.slice(1));if(!path||path.includes('\\')||path.includes('\0'))throw Error('Invalid Office package relationship target.');return path;
}
const property=(layers:Element[],name:string,attribute='val')=>{let result:string|undefined;for(const layer of layers){const node=child(layer,name);if(node?.hasAttributeNS(W,attribute))result=value(node,attribute)}return result};
const toggle=(layers:Element[],name:string)=>{let result:boolean|undefined;for(const layer of layers){const node=child(layer,name);if(node){const on=!['0','false','off'].includes(value(node)??'true');if(layer.parentElement?.namespaceURI===W&&layer.parentElement.localName==='style'){if(on)result=!(result??false)}else result=on}}return result};
/** Converts a documented editable subset. Compatibility notes must remain visible
 * and be persisted by the caller; this is not a full Word rendering engine. */
export function importDocsDocx(bytes:Uint8Array):DocxImportResult{
 const pkg=new OfficeZipPackage(bytes),warnings=new Set<string>(),documents=new Map<string,XMLDocument>();
 const warn=(message:string)=>{if(warnings.size<64)warnings.add(message)};
 let imageCount=0,imageBytes=0,imagePixels=0;
 function xml(path:string){
  const cached=documents.get(path);if(cached)return cached;
  const result=new DOMParser().parseFromString(pkg.readXmlText(path),'application/xml');if(result.getElementsByTagName('parsererror').length)throw Error('Malformed DOCX XML: '+path);
  const stack:Array<{node:Element;depth:number}>=[{node:result.documentElement,depth:0}];let count=0;
  while(stack.length){const current=stack.pop()!;if(++count>100000||current.depth>128)throw Error('DOCX XML structure exceeds the supported complexity limit.');for(const node of current.node.children)stack.push({node,depth:current.depth+1})}
  documents.set(path,result);return result;
 }
 function relationships(path:string){
  const map=new Map<string,Relation>();if(!pkg.hasPart(path))return map;
  const root=xml(path).documentElement;if(root.namespaceURI!==P||root.localName!=='Relationships')throw Error('Invalid DOCX relationships part.');
  for(const node of children(root,'Relationship',P)){const id=node.getAttribute('Id');if(!id||map.has(id))throw Error('Invalid or duplicate DOCX relationship identifier.');map.set(id,{type:node.getAttribute('Type')??'',target:node.getAttribute('Target')??'',external:node.getAttribute('TargetMode')==='External'})}return map;
 }
 if(pkg.partNames.some(name=>/vbaProject\.bin$/i.test(name)))throw Error('Macro-enabled Office packages are unsupported.');
 const rootRelations=relationships('_rels/.rels'),main=[...rootRelations.values()].filter(rel=>rel.type===R+'/officeDocument');if(main.length!==1||main[0].external)throw Error('The package does not identify one supported Word document.');
 const mainPath=partTarget('',main[0].target),types=xml('[Content_Types].xml').documentElement;
 if(types.namespaceURI!==C||types.localName!=='Types'||!children(types,'Override',C).some(node=>partTarget('',node.getAttribute('PartName')??'')===mainPath&&node.getAttribute('ContentType')==='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'))throw Error('Choose a supported .docx document, not a template or another Office format.');
 const mainXml=xml(mainPath),root=mainXml.documentElement;if(root.namespaceURI!==W||root.localName!=='document')throw Error('This WordprocessingML namespace is unsupported.');
 const body=child(root,'body');if(!body)throw Error('DOCX document body is missing.');
 const bookmarkNames=new Map<string,string>(),bookmarkCases=new Set<string>();
 for(const entry of body.getElementsByTagNameNS(W,'bookmarkStart')){const name=value(entry,'name'),id=value(entry,'id');if(!validDocsBookmarkName(name)){warn('Unsupported or hidden bookmark names were omitted.');continue;}if(!id||!/^\d+$/.test(id)||bookmarkNames.has(id)||bookmarkCases.has(name.toLowerCase())||bookmarkNames.size>=1000)throw Error('DOCX bookmarks contain duplicate, invalid or excessive identifiers.');bookmarkNames.set(id,name);bookmarkCases.add(name.toLowerCase());const end=entry.nextElementSibling;if(end?.localName!=='bookmarkEnd'||value(end,'id')!==id)warn('Bookmark ranges were opened as point anchors at their starting position.');}
 const slash=mainPath.lastIndexOf('/'),relsPath=mainPath.slice(0,slash+1)+'_rels/'+mainPath.slice(slash+1)+'.rels',relations=relationships(relsPath);
 function embeddedPicture(drawing:Element):HTMLImageElement|undefined{
  const blips=[...drawing.getElementsByTagNameNS(A,'blip')];if(blips.length!==1){warn('Unsupported drawing images or effects were omitted.');return undefined}
  const embed=blips[0].getAttributeNS(R,'embed');if(!embed){warn('Linked pictures are not downloaded or retained.');return undefined}
  const relation=relations.get(embed);if(!relation||relation.type!==R+'/image')throw Error('DOCX picture relationship is missing or invalid.');if(relation.external){warn('Linked pictures are not downloaded or retained.');return undefined}
  const bytes=pkg.readPart(partTarget(mainPath,relation.target));
  if(bytes.length<8||![137,80,78,71,13,10,26,10].every((value,index)=>bytes[index]===value)){warn('Only embedded PNG pictures are retained; other image formats were omitted.');return undefined}
  if(bytes.length>8*1024*1024)throw Error('DOCX PNG picture exceeds 8 MiB.');inspectPng(bytes);
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),pixels=view.getUint32(16)*view.getUint32(20);if(++imageCount>32||(imageBytes+=bytes.length)>16*1024*1024||(imagePixels+=pixels)>32_000_000)throw Error('DOCX PNG pictures exceed 32 images, 16 MiB or 32 million total pixels.');
  const properties=drawing.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing','docPr')[0],description=properties?.getAttribute('descr')??properties?.getAttribute('title')??'';if(description.length>1024)throw Error('DOCX picture description exceeds 1024 characters.');
  let raw='';for(let at=0;at<bytes.length;at+=8192)raw+=String.fromCharCode(...bytes.subarray(at,at+8192));const image=document.createElement('img');image.src='data:image/png;base64,'+btoa(raw);image.alt=description;
  warn('Embedded PNG pictures use editable block-image layout; original size, wrapping, crop and drawing effects may differ.');return image;
 }
 function related(suffix:string){const relation=[...relations.values()].find(rel=>rel.type===R+'/'+suffix);if(!relation)return undefined;if(relation.external)throw Error('External DOCX style/numbering resources are unsupported.');return xml(partTarget(mainPath,relation.target)).documentElement}
 const settings=related('settings'),protection=child(settings,'documentProtection');if(protection&&!['0','false','off'].includes(value(protection,'enforcement')??'false'))throw Error('Protected DOCX editing is unsupported. Open an authorised unprotected copy.');if(pkg.partNames.some(name=>name.startsWith('_xmlsignatures/')))warn('Digital signatures are not retained or validated; keep the original signed file.');
 const stylesRoot=related('styles'),numberingRoot=related('numbering'),themeRoot=related('theme');if(stylesRoot)warn('Word style definitions were flattened to supported editable formatting.');const background=child(root,'background'),backgroundColor=value(background,'color'),pageColor=backgroundColor&&/^[0-9a-f]{6}$/i.test(backgroundColor)?'#'+backgroundColor.toUpperCase():undefined;if(background&&!pageColor)warn('Unsupported page background uses the default page color.');if(background&&(background.children.length||value(background,'themeColor')))warn('Only explicit solid RGB page backgrounds are retained; background themes and drawings are omitted.');
 for(const [part,name,namespace]of [[stylesRoot,'styles',W],[numberingRoot,'numbering',W],[themeRoot,'theme',A]] as const)if(part&&(part.namespaceURI!==namespace||part.localName!==name))throw Error('Unsupported DOCX '+name+' part.');
 const defaults=child(stylesRoot,'docDefaults'),defaultP=child(child(defaults,'pPrDefault'),'pPr'),defaultR=child(child(defaults,'rPrDefault'),'rPr');
 const styles=new Map<string,Element>();for(const style of children(stylesRoot,'style')){const id=value(style,'styleId');if(id){if(styles.has(id))throw Error('Duplicate DOCX style identifier.');styles.set(id,style)}}
 function styleChain(id:string|undefined,seen=new Set<string>()):Element[]{if(!id)return [];if(seen.has(id)||seen.size>20)throw Error('Cyclic or excessive DOCX style inheritance.');seen.add(id);const style=styles.get(id);if(!style){warn('Some referenced styles were unavailable.');return []}return [...styleChain(value(child(style,'basedOn')),seen),style]}
 let defaultStyle=[...styles.values()].find(style=>value(style,'type')==='paragraph'&&['1','true','on'].includes(value(style,'default')??''));
 if(!defaultStyle)defaultStyle=styles.get('Normal');
 const themeColours=new Map<string,string>(),themeFonts=new Map<string,string>();
 if(themeRoot){const scheme=themeRoot.getElementsByTagNameNS(A,'clrScheme')[0];for(const item of children(scheme,undefined,A)){const colour=children(item,undefined,A)[0],raw=colour?.getAttribute('val'),hex=raw&&/^[\da-f]{6}$/i.test(raw)?raw:colour?.getAttribute('lastClr');if(hex&&/^[\da-f]{6}$/i.test(hex))themeColours.set(item.localName,hex)}const fontScheme=themeRoot.getElementsByTagNameNS(A,'fontScheme')[0];for(const kind of ['major','minor']){const font=child(child(fontScheme,kind+'Font',A),'latin',A)?.getAttribute('typeface');if(font)themeFonts.set(kind,font)}}
 for(const [alias,key]of Object.entries({dark1:'dk1',dark2:'dk2',light1:'lt1',light2:'lt2',text1:'dk1',text2:'dk2',background1:'lt1',background2:'lt2',hyperlink:'hlink',followedHyperlink:'folHlink'}))if(themeColours.has(key))themeColours.set(alias,themeColours.get(key)!);
 function colour(layers:Element[],name:string){
  const explicit=property(layers,name),theme=property(layers,name,'themeColor');let hex=theme?themeColours.get(theme):undefined;
  if(theme){warn('Theme fonts and colours were resolved; theme links are not retained.');if(!hex&&explicit&&/^[\da-f]{6}$/i.test(explicit))hex=explicit}
  else if(explicit&&/^[\da-f]{6}$/i.test(explicit))hex=explicit;
  if(explicit==='auto'&&!theme)return '#000000';if(!hex){if(explicit||theme)warn('Some unsupported colours were omitted.');return undefined}
  const tint=property(layers,name,'themeTint'),shade=property(layers,name,'themeShade');if(tint||shade){const factor=parseInt(tint??shade!,16)/255;if(!Number.isFinite(factor)||factor<0||factor>1){warn('Some theme colour adjustments were omitted.')}else hex=hex.match(/../g)!.map(pair=>{const number=parseInt(pair,16);return Math.round(tint?number+(255-number)*factor:number*factor).toString(16).padStart(2,'0')}).join('')}
  return '#'+hex;
 }
 function number(raw:string|undefined,min:number,max:number,label:string){if(raw===undefined)return undefined;const result=Number(raw);if(!Number.isFinite(result)||result<min||result>max){warn('Some '+label+' values exceed editor support.');return undefined}return result}
 function runProperties(layers:Element[],element:HTMLElement){
  const family=property(layers,'rFonts','ascii')??property(layers,'rFonts','hAnsi'),theme=property(layers,'rFonts','asciiTheme')??property(layers,'rFonts','hAnsiTheme');let font=family;
  if(!font&&theme){font=themeFonts.get(theme.startsWith('major')?'major':'minor');warn('Theme fonts and colours were resolved; theme links are not retained.');if(!font)warn('Some theme fonts were unavailable.')}
  if(font){element.style.fontFamily=font.includes(',')?JSON.stringify(font):font;if(!element.style.fontFamily)warn('Some font-family syntax was unsupported.')}
  const size=number(property(layers,'sz'),1,1200,'font-size');if(size!==undefined)element.style.fontSize=size/2+'pt';const fill=colour(layers,'color');if(fill)element.style.color=fill;
  const bold=toggle(layers,'b'),italic=toggle(layers,'i'),strike=toggle(layers,'strike');
  if(bold!==true)element.style.fontWeight='400';if(italic===false){element.style.fontStyle='normal';warn('Some negative font-style overrides are not retained by the editor schema.')}
  const highlight=property(layers,'highlight'),shading=property(layers,'shd','fill');let background:string|undefined;
  const highlights:Record<string,string>={yellow:'#ffff00',green:'#00ff00',cyan:'#00ffff',magenta:'#ff00ff',blue:'#0000ff',red:'#ff0000',darkBlue:'#000080',darkCyan:'#008080',darkGreen:'#008000',darkMagenta:'#800080',darkRed:'#800000',darkYellow:'#808000',darkGray:'#808080',lightGray:'#c0c0c0',black:'#000000',white:'#ffffff'};
  if(highlight&&highlight!=='none'){background=highlights[highlight];if(!background)warn('Some highlight colours were unsupported.')}
  const highlightColour=background;if(shading&&/^[\da-f]{6}$/i.test(shading)){if(highlightColour)warn('Overlapping run shading/highlight was converted to the visible highlight.');else background='#'+shading}if(highlightColour)background=undefined;
  const underline=property(layers,'u'),vertical=property(layers,'vertAlign');if(underline&&!['single','none'].includes(underline))warn('Special underline styles were converted to single underline.');
  for(const layer of layers)for(const prop of children(layer))if(!['rFonts','sz','szCs','color','b','bCs','i','iCs','strike','u','vertAlign','highlight','shd','lang'].includes(prop.localName))warn('Some advanced run formatting or revision metadata is unsupported.');
  return {bold:bold===true,italic:italic===true,strike:strike===true,underline:!!underline&&underline!=='none',vertical,background,highlight:highlightColour};
 }
 function paragraphProperties(layers:Element[],element:HTMLElement,isList:boolean){
  const align=property(layers,'jc');if(align){const mapped=align==='both'?'justify':align==='start'?'left':align==='end'?'right':align;if(['left','center','right','justify'].includes(mapped))element.style.textAlign=mapped;else warn('Some paragraph alignment modes were simplified.')}
  for(const [attribute,css]of [['before','marginTop'],['after','marginBottom']] as const){const size=number(property(layers,'spacing',attribute),0,12000,'paragraph spacing');if(size!==undefined)element.style[css]=size/20+'pt'}
  const line=number(property(layers,'spacing','line'),1,32767,'line-height');if(line!==undefined){const rule=property(layers,'spacing','lineRule')??'auto';element.style.lineHeight=rule==='auto'?String(line/240):line/20+'pt';if(rule==='atLeast')warn('Minimum line heights were converted to fixed line heights.')}
  const indent=number(property(layers,'ind','left')??property(layers,'ind','start'),0,7200,'paragraph indent');if(indent!==undefined&&!isList)element.style.marginLeft=indent/15+'px';if(isList&&indent)warn('List indent positions use editor list layout.');
  if(property(layers,'ind','right')||property(layers,'ind','end'))warn('Right paragraph indents are not retained.');
  if(property(layers,'ind','firstLine')||property(layers,'ind','hanging'))warn('First-line and hanging indents are not retained outside editor list layout.');
  const fill=property(layers,'shd','fill');if(fill&&/^[\da-f]{6}$/i.test(fill))element.style.backgroundColor='#'+fill;
  for(const layer of layers){const borders=child(layer,'pBdr');if(borders)for(const border of children(borders)){if(!['top','left','bottom','right'].includes(border.localName)){warn('Joined or additional paragraph border rules were omitted.');continue}const kind=value(border),css=kind==='single'?'solid':kind;if(kind==='nil'||kind==='none'){element.style.setProperty('border-'+border.localName,'none');continue}const width=number(value(border,'sz'),1,96,'border width'),hex=value(border,'color');if(width!==undefined&&['solid','dashed','dotted','double'].includes(css??'')&&hex&&/^[\da-f]{6}$/i.test(hex))element.style.setProperty('border-'+border.localName,`${width/8}pt ${css} #${hex}`);else warn('Some paragraph border styles or colours were omitted.')}}
  const known=['pStyle','numPr','jc','spacing','ind','shd','pBdr','rPr','outlineLvl','keepNext','keepLines','widowControl','contextualSpacing','snapToGrid'];for(const layer of layers)if(children(layer).some(prop=>!known.includes(prop.localName)))warn('Some paragraph pagination, tab or advanced layout properties were not retained.');
 }
 function numberDefinition(id:string,level:number){
  const num=children(numberingRoot,'num').find(node=>value(node,'numId')===id),abstractId=value(child(num,'abstractNumId')),abstract=children(numberingRoot,'abstractNum').find(node=>value(node,'abstractNumId')===abstractId),override=children(num,'lvlOverride').find(node=>Number(value(node,'ilvl'))===level),definition=child(override,'lvl')??children(abstract,'lvl').find(node=>Number(value(node,'ilvl'))===level);
  if(!num||!definition){warn('Missing numbering definitions were converted to plain paragraphs.');return undefined}
  const format=value(child(definition,'numFmt'))??'decimal',start=number(value(child(override,'startOverride'))??value(child(definition,'start'))??'1',1,2147483647,'list start')??1,text=value(child(definition,'lvlText'));
  if(format!=='bullet'&&text&&text!==`%${level+1}.`)warn('Compound/custom numbering markers were simplified.');if(!['decimal','bullet','lowerLetter','upperLetter','lowerRoman','upperRoman'].includes(format))warn('Some numbering formats were converted to decimal markers.');
  return {format,start};
 }
 let cellCount=0;const counters=new Map<string,number>(),usedLists=new Set<string>();
 function renderParagraph(source:Element){
  const direct=child(source,'pPr'),styleId=value(child(direct,'pStyle'))??value(defaultStyle,'styleId'),chain=styleChain(styleId),pLayers=[...(defaultP?[defaultP]:[]),...chain.flatMap(style=>children(style,'pPr')),...(direct?[direct]:[])],rLayers=[...(defaultR?[defaultR]:[]),...chain.flatMap(style=>children(style,'rPr')),...pLayers.flatMap(layer=>children(layer,'rPr'))];
  let numId:string|undefined,level=0;for(const layer of pLayers){const num=child(layer,'numPr');numId=value(child(num,'numId'))??numId;const raw=value(child(num,'ilvl'));if(raw!==undefined){const parsed=Number(raw);if(!Number.isInteger(parsed)||parsed<0||parsed>8)throw Error('Unsupported DOCX list level.');level=parsed}}
  const definition=numId&&numId!=='0'?numberDefinition(numId,level):undefined,list=definition?{id:numId!,level,...definition}:undefined;
  const names=[styleId??'',...chain.flatMap(style=>[value(style,'styleId')??'',value(child(style,'name'))??''])],heading=names.map(name=>/^heading\s*([1-6])$/i.exec(name)).find(Boolean),outline=number(property(pLayers,'outlineLvl'),0,9,'outline level'),levelNumber=outline===undefined?(heading?Number(heading[1]):undefined):outline<6?outline+1:undefined;if(outline!==undefined&&outline>=6&&outline<9)warn('Outline levels 7–9 were opened as ordinary paragraphs.');
  let named=levelNumber&&levelNumber<=3?'Heading '+levelNumber:names.some(name=>/^title$/i.test(name))?'Title':names.some(name=>/^subtitle$/i.test(name))?'Subtitle':names.some(name=>/^nospacing|no spacing$/i.test(name))?'No Spacing':undefined;
  const element=document.createElement(levelNumber&&!list?'h'+levelNumber:'p');if(named)element.setAttribute('data-doc-style',named);if(levelNumber&&levelNumber>3&&list)warn('Numbered heading levels 4–6 were converted to list paragraphs.');
  paragraphProperties(pLayers,element,!!list);
  let pageBreak=false;
  function inline(parent:Element,host:HTMLElement,depth=0){
   if(depth>40)throw Error('DOCX inline nesting exceeds the supported limit.');
   for(const node of parent.children){if(node.namespaceURI!==W){warn('Some non-Word or drawing content was not imported.');continue}
    if(node.localName==='pPr'||node.localName==='rPr')continue;
    if(node.localName==='r'){
     const directRun=child(node,'rPr'),characterStyle=value(child(directRun,'rStyle')),characterChain=characterStyle?styleChain(characterStyle):[],layers=[...rLayers,...characterChain.flatMap(style=>children(style,'rPr')),...(directRun?[directRun]:[])],span=document.createElement('span'),format=runProperties(layers,span);let leaf:HTMLElement=span;
     for(const [enabled,tag]of [[format.bold,'strong'],[format.italic,'em'],[format.underline,'u'],[format.strike,'s'],[format.vertical==='subscript','sub'],[format.vertical==='superscript','sup']] as const)if(enabled){const wrapper=document.createElement(tag);leaf.appendChild(wrapper);leaf=wrapper}
     if(format.background)span.style.backgroundColor=format.background;if(format.highlight){const marker=document.createElement('mark');marker.setAttribute('data-color',format.highlight);marker.style.backgroundColor=format.highlight;leaf.appendChild(marker);leaf=marker}inline(node,leaf,depth+1);if(span.childNodes.length)host.appendChild(span);
    }else if(node.localName==='t')host.appendChild(document.createTextNode(node.textContent??''));
    else if(node.localName==='tab')host.appendChild(document.createTextNode('\t'));
    else if(node.localName==='br'||node.localName==='cr'){if(value(node,'type')==='page'){pageBreak=true;warn('Page-break positions inside paragraphs may differ.')}host.appendChild(document.createElement('br'))}
    else if(node.localName==='hyperlink'){
     const anchor=value(node,'anchor');if(anchor&&[...bookmarkNames.values()].includes(anchor)){const link=document.createElement('a');link.setAttribute('href','#'+anchor);inline(node,link,depth+1);host.appendChild(link);continue;}
     const relation=relations.get(node.getAttributeNS(R,'id')??'');if(relation?.external&&/^(https?:\/\/|mailto:|tel:)/i.test(relation.target.trim())){const link=document.createElement('a');link.setAttribute('href',relation.target.trim());inline(node,link,depth+1);host.appendChild(link)}else{warn('Internal or unsupported hyperlink targets were converted to plain text.');inline(node,host,depth+1)}
    }else if(['ins','smartTag','sdtContent','customXml'].includes(node.localName)){warn('Tracked changes or content-control semantics are not retained.');inline(node,host,depth+1)}
    else if(node.localName==='sdt'){warn('Content controls were opened as ordinary text.');const content=child(node,'sdtContent');if(content)inline(content,host,depth+1)}
    else if(node.localName==='del'||node.localName==='moveFrom')warn('Deleted/revision history is not retained; inserted/current text is shown.');
    else if(node.localName==='fldSimple'){warn('Fields and generated references were opened as cached text.');inline(node,host,depth+1)}
    else if(node.localName==='bookmarkStart'){const name=bookmarkNames.get(value(node,'id')??'');if(name){const anchor=document.createElement('span');anchor.setAttribute('data-doc-bookmark',name);anchor.id=name;host.appendChild(anchor)}}
    else if(['bookmarkEnd','proofErr','lastRenderedPageBreak'].includes(node.localName)){}
    else if(node.localName==='instrText'||node.localName==='fldChar')warn('Fields and generated references were opened as cached text.');
    else if(node.localName==='drawing'){const image=embeddedPicture(node);if(image)host.appendChild(image)}
    else if(node.localName==='pict'||node.localName==='object')warn('Legacy pictures, shapes and embedded objects are not imported in this profile.');
    else if(['footnoteReference','endnoteReference','commentReference','commentRangeStart','commentRangeEnd'].includes(node.localName))warn('Footnotes, endnotes and comments are not retained.');
    else{warn('Some unsupported inline content was omitted.');if(node.getElementsByTagNameNS(W,'t').length)inline(node,host,depth+1)}
   }
  }
  inline(source,element);
  if(pageBreak&&!element.textContent?.trim()&&!list){const marker=document.createElement('div');marker.setAttribute('data-page-break','true');return {element:marker,list:undefined}}
  if(pageBreak)warn('Mixed text/page-break paragraphs were simplified to line breaks.');
  return {element,list};
 }
 function container(source:Element,host:HTMLElement,depth=0){
  if(depth>40)throw Error('DOCX block nesting exceeds the supported limit.');
  let stack:Array<{level:number;id:string;list:HTMLOListElement|HTMLUListElement;last:HTMLLIElement}>=[];
  for(const node of source.children){
   if(node.namespaceURI!==W){warn('Some drawing or alternative content was omitted.');continue}
   if(node.localName==='p'){
    const parsed=renderParagraph(node),num=parsed.list;
    if(!num){stack=[];host.appendChild(parsed.element);continue}
    while(stack.length&&stack.at(-1)!.level>num.level)stack.pop();if(stack.at(-1)?.level===num.level&&stack.at(-1)?.id!==num.id)stack.pop();
    let frame=stack.at(-1);if(!frame||frame.level!==num.level||frame.id!==num.id){
     if(frame&&num.level>frame.level+1||!frame&&num.level>0)warn('Skipped list levels were simplified without adding artificial parent items.');
     const list=document.createElement(num.format==='bullet'?'ul':'ol');const key=num.id+':'+num.level,start=counters.get(key)??num.start;
     if(list.tagName==='OL'){(list as HTMLOListElement).start=start;const types:Record<string,string>={lowerLetter:'a',upperLetter:'A',lowerRoman:'i',upperRoman:'I'};if(types[num.format])list.setAttribute('type',types[num.format])}
     if(frame)frame.last.appendChild(list);else{host.appendChild(list);if(usedLists.has(key))warn('List continuation links were flattened to separate editable lists.');usedLists.add(key)}
     frame={level:num.level,id:num.id,list,last:document.createElement('li')};stack.push(frame);
    }
    const item=document.createElement('li');item.appendChild(parsed.element);frame.list.appendChild(item);frame.last=item;const key=num.id+':'+num.level;counters.set(key,(counters.get(key)??num.start)+1);for(const candidate of counters.keys())if(candidate.startsWith(num.id+':')&&Number(candidate.split(':')[1])>num.level)counters.delete(candidate);
   }else if(node.localName==='tbl'){
    stack=[];warn('Table-level styling and vertical layout use editor defaults.');const table=document.createElement('table'),grid=children(child(node,'tblGrid'),'gridCol').map(column=>number(value(column,'w'),1,31680,'table width'));
    const tablePr=child(node,'tblPr');if(children(tablePr).some(prop=>!['tblW','tblBorders','tblLook'].includes(prop.localName)))warn('Table styles, conditional formatting and advanced layout were simplified.');
    let expectedColumns=grid.length;let active=new Map<number,{cell:HTMLTableCellElement;span:number;rows:number;last:number}>();const rows=children(node,'tr');
    rows.forEach((row,rowIndex)=>{
     const rowPr=child(row,'trPr');if(child(rowPr,'gridBefore')||child(rowPr,'gridAfter'))throw Error('Sparse DOCX table rows are not supported.');const tr=document.createElement('tr'),next=new Map<number,{cell:HTMLTableCellElement;span:number;rows:number;last:number}>();let column=0;
     for(const sourceCell of children(row,'tc')){
      if(++cellCount>10000)throw Error('DOCX table-cell count exceeds the supported limit.');const props=child(sourceCell,'tcPr'),rawSpan=Number(value(child(props,'gridSpan'))??1);if(!Number.isInteger(rawSpan)||rawSpan<1||rawSpan>63||column+rawSpan>63)throw Error('Unsupported DOCX table span.');if(child(props,'hMerge'))throw Error('Legacy horizontal table merges are unsupported.');
      const merge=child(props,'vMerge'),continuation=merge&&value(merge)!=='restart';
      if(continuation){const anchor=active.get(column);if(!anchor||anchor.span!==rawSpan||anchor.last!==rowIndex-1||Array.from({length:rawSpan},(_,i)=>active.get(column+i)).some(value=>value!==anchor))throw Error('Malformed vertical DOCX table merge.');if([...sourceCell.getElementsByTagNameNS(W,'t')].some(text=>text.textContent?.trim()))throw Error('Text-bearing vertical merge continuations are unsupported.');anchor.rows++;anchor.last=rowIndex;anchor.cell.rowSpan=anchor.rows;for(let i=0;i<rawSpan;i++)next.set(column+i,anchor);column+=rawSpan;continue}
      const header=toggle(rowPr?[rowPr]:[],'tblHeader')===true,cell=document.createElement(header?'th':'td');if(rawSpan>1)cell.colSpan=rawSpan;if(rawSpan>1||merge)warn('Merge structure is retained; DOCX export of merged cells is not yet supported. Save a native copy.');const widths=grid.slice(column,column+rawSpan);if(widths.length===rawSpan&&widths.every(value=>value!==undefined))cell.setAttribute('data-colwidth',widths.map(width=>Math.max(1,Math.round(width!/15))).join(','));
      if(children(props).some(prop=>!['tcW','gridSpan','vMerge'].includes(prop.localName)))warn('Some cell-level fill, borders or vertical layout properties were not retained.');container(sourceCell,cell,depth+1);if(!cell.childNodes.length)cell.appendChild(document.createElement('p'));tr.appendChild(cell);
      if(merge){const anchor={cell,span:rawSpan,rows:1,last:rowIndex};for(let i=0;i<rawSpan;i++)next.set(column+i,anchor)}column+=rawSpan;
     }
     if(!expectedColumns)expectedColumns=column;if(!column||column!==expectedColumns)throw Error('Irregular DOCX table grids are unsupported.');active=next;table.appendChild(tr);
    });if(!rows.length)throw Error('Empty DOCX table structures are unsupported.');host.appendChild(table);
   }else if(node.localName==='tcPr')continue;
   else if(node.localName==='sectPr')warn('Section metadata, header/footer offsets and advanced layout are not retained.');
   else if(node.localName==='sdt'){warn('Block content controls were converted to ordinary content.');stack=[];const content=child(node,'sdtContent');if(content)container(content,host,depth+1)}
   else if(node.localName==='altChunk')warn('Alternative embedded document content was not imported.');
   else if(node.localName==='bookmarkStart'||node.localName==='bookmarkEnd')warn('Bookmarks are not retained.');
   else{warn('Some unsupported block content or revisions were simplified.');stack=[];if(children(node,'p').length||children(node,'tbl').length)container(node,host,depth+1)}
  }
 }
 for(const relation of relations.values())if(/\/(header|footer|footnotes|endnotes|comments)$/.test(relation.type))warn('Headers, footers, footnotes, endnotes and comments are not retained.');
 let pageLayout:DocsPageLayout|undefined;const sections=[...mainXml.getElementsByTagNameNS(W,'sectPr')];
 if(sections.length===1&&sections[0].parentElement===body){const section=sections[0],size=child(section,'pgSz'),margins=child(section,'pgMar'),width=Number(value(size,'w')),height=Number(value(size,'h')),orient=width>height?'Landscape':'Portrait';const match=Object.entries(paperSizes).find(([,dimensions])=>{const [w,h]=orient==='Landscape'?[dimensions[1],dimensions[0]]:dimensions;return Math.abs(width-w/25.4*1440)<=2&&Math.abs(height-h/25.4*1440)<=2});
  if(match&&['top','right','bottom','left'].every(side=>/^\d+$/.test(value(margins,side)??''))){const candidate={size:match[0],orientation:orient,margins:Object.fromEntries(['top','right','bottom','left'].map(side=>[side,Number(value(margins,side))/1440*25.4]))};if(isDocsPageLayout(candidate))pageLayout=candidate}
  if(!pageLayout)warn('Unsupported or incomplete page size/margins use the existing editor defaults.');if(value(margins,'gutter')&&value(margins,'gutter')!=='0')warn('Page gutters and mirrored margins are not retained.');
 }else if(sections.length)warn('Multiple or nested sections use the existing editor page defaults.');
 if(pageColor){const base=pageLayout??defaultDocsPageLayout;pageLayout={...base,margins:{...base.margins},pageColor};}
 const output=document.createElement('div');container(body,output);if(!output.textContent?.trim()&&!output.querySelector('table,img,[data-page-break]')&&['drawing','pict','object','footnoteReference','endnoteReference'].some(name=>mainXml.getElementsByTagNameNS(W,name).length))throw Error('This DOCX has no supported editable body content; its objects or notes are unsupported.');return {html:output.innerHTML||'<p></p>',warnings:[...warnings],...(pageLayout?{pageLayout}:{})};
}

export async function readDocxFile(file:File){
 if(!Number.isFinite(file.size)||file.size<0||file.size>officeZipLimits.compressedBytes)throw Error('Choose a DOCX file up to 20 MiB.');
 if(typeof file.arrayBuffer==='function')return new Uint8Array(await file.arrayBuffer());
 return new Promise<Uint8Array>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(new Uint8Array(reader.result as ArrayBuffer));reader.onerror=()=>reject(Error('The DOCX file could not be read.'));reader.onabort=()=>reject(Error('DOCX reading was cancelled.'));reader.readAsArrayBuffer(file)});
}
