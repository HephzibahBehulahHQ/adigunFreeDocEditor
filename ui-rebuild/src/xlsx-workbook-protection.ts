const spreadsheetNamespace='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const xmlnsNamespace='http://www.w3.org/2000/xmlns/';
const falseFlags=new Set(['lockStructure','lockWindows','lockRevision']);
/** Accept inert writer metadata only. This neither unlocks nor supports protected workbooks. */
export function assertInertWorkbookProtection(workbook:Element):void{
 const reject=():never=>{throw Error('Active or unsupported workbook protection metadata is outside the editable XLSX profile.');};
 // Include namespace lookalikes and nested markers rather than silently reading only the first.
 const markers=[...workbook.getElementsByTagName('*')].filter(element=>element.localName.toLowerCase()==='workbookprotection');
 if(!markers.length)return;if(markers.length!==1)reject();const marker=markers[0];
 if(marker.localName!=='workbookProtection'||marker.parentElement!==workbook||marker.namespaceURI!==spreadsheetNamespace)reject();
 for(const attribute of [...marker.attributes]){
  // Namespace declarations carry XML structure, not workbook security settings.
  // The element's actual namespace was checked above; prefixed security attributes remain forbidden.
  if(attribute.namespaceURI===xmlnsNamespace)continue;
  if(attribute.namespaceURI!==null||!falseFlags.has(attribute.name))reject();
  const value=attribute.value.replace(/^[\x20\t\r\n]+|[\x20\t\r\n]+$/g,'');
  if(value!=='0'&&value!=='false')reject();
 }
 for(const node of [...marker.childNodes])if(node.nodeType!==3||!/^[\x20\t\r\n]*$/.test(node.nodeValue??''))reject();
}
