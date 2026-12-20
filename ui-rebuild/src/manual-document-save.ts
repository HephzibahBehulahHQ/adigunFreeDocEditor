import type {FileDoc} from './model';
export type SaveDestination='choose'|'laptop'|'drive'|'folder';
export function documentSaveName(value:string){const name=value.trim();if(!name||name.length>200||/[\x00-\x1f]/.test(name)||/^Untitled(?:\.(?:docx|xlsx|pptx|pdf|adigun\.json))?$/i.test(name))throw Error('Choose a meaningful document name of 1–200 characters.');return name}
export function documentFileName(name:string,extension:string){const value=documentSaveName(name);if(value==='.'||value==='..'||/[\\/<>:"|?*]/.test(value)||/\.$/.test(value)||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(value))throw Error('Choose a filename without file-path characters.');return value.replace(/(?:\.adigun\.json|\.(?:docx|xlsx|pptx|pdf))$/i,'')+extension}
export function namedDocumentSnapshot(document:FileDoc,name:string):FileDoc{return {...structuredClone(document),name:documentSaveName(name)}}
