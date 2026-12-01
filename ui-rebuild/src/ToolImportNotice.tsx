import type {ToolImportInfo} from './model';
export function ToolImportNotice({info}:{info:ToolImportInfo}){
 return <aside className="docs-import-notice" aria-label="Studio conversion notes"><strong>Imported from Markdown & HTML Studio</strong><span>{info.sourceName}</span><p>Keep the original source. This document contains the supported editable formatting.</p>{info.warnings.length>0&&<details><summary>Conversion notes ({info.warnings.length})</summary><ul>{info.warnings.map((note,index)=><li key={index}>{note}</li>)}</ul></details>}</aside>;
}
