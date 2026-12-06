import type {DocxImportInfo} from './model';
export function DocsImportNotice({info,originalRetained=false,onOriginal}:{info:DocxImportInfo;originalRetained?:boolean;onOriginal?:()=>void}){
 return <aside className="docs-import-notice" aria-label="DOCX import compatibility" data-docx-import="docs-docx-import">
  <strong>Imported DOCX · editable subset</strong><span>{info.sourceName}</span>
  <p>{originalRetained?'The original DOCX is retained separately. Unsupported features are not part of the editable conversion, and Word layout may differ.':'Keep the original DOCX. Unsupported features are not stored in this project, and Word layout may differ.'}</p>{onOriginal&&<button onClick={onOriginal}>Download original Word document</button>}
  {info.warnings.length>0&&<details open><summary>Conversion notes ({info.warnings.length})</summary><ul>{info.warnings.map((warning,index)=><li key={index}>{warning}</li>)}</ul></details>}
 </aside>;
}
