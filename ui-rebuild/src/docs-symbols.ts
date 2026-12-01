import type {Editor} from '@tiptap/core';
import {TextSelection,AllSelection} from '@tiptap/pm/state';
import {runDocsAction} from './docs-history.ts';
export const symbolGroups={
 Common:[['©','Copyright'],['®','Registered'],['™','Trademark'],['§','Section'],['¶','Paragraph'],['°','Degree'],['•','Bullet'],['…','Ellipsis'],['–','En dash'],['—','Em dash'],['✓','Check mark'],['→','Right arrow']],
 Mathematics:[['±','Plus-minus'],['×','Multiplication'],['÷','Division'],['≠','Not equal'],['≤','Less than or equal'],['≥','Greater than or equal'],['∞','Infinity'],['√','Square root'],['∑','Summation'],['∫','Integral'],['π','Pi'],['≈','Approximately equal']],
 Greek:[['α','Alpha'],['β','Beta'],['γ','Gamma'],['δ','Delta'],['ε','Epsilon'],['θ','Theta'],['λ','Lambda'],['μ','Mu'],['σ','Sigma'],['φ','Phi'],['ω','Omega'],['Ω','Capital omega']],
 Currency:[['€','Euro'],['£','Pound'],['¥','Yen'],['¢','Cent'],['₹','Rupee'],['₦','Naira'],['₩','Won'],['₽','Ruble'],['₺','Lira'],['₴','Hryvnia'],['₱','Peso'],['₿','Bitcoin']],
} as const;
export function isInsertableSymbol(value:string){if(typeof value!=='string'||Array.from(value).length!==1||/[\p{C}\p{Zl}\p{Zp}]/u.test(value))return false;const cp=value.codePointAt(0)!;return !(cp>=0xfdd0&&cp<=0xfdef)&&cp%65536<65534}
export function symbolFromCode(value:string):string|null{const match=/^(?:U\+)?([0-9a-f]{1,6})$/i.exec(value.trim());if(!match)return null;const cp=parseInt(match[1],16);if(cp>0x10ffff)return null;const symbol=String.fromCodePoint(cp);return isInsertableSymbol(symbol)?symbol:null}
export function insertDocsSymbol(editor:Editor,symbol:string){if(editor.isDestroyed||!editor.isEditable||!(editor.state.selection instanceof TextSelection||editor.state.selection instanceof AllSelection)||!isInsertableSymbol(symbol))return false;return runDocsAction(editor,()=>editor.commands.insertContent({type:'text',text:symbol}))}
