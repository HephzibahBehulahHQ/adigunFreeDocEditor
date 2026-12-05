import {readFileSync} from 'node:fs';
/**
 * Logical DOM harness only: supply the entry module URL for import.meta.url,
 * which JSDOM's script evaluator cannot parse. Remove only Vite's trailing
 * named-export list (bindings remain); retain all executable built statements.
 * Workers, dynamic modules and PDF rendering require the real-browser checks.
 */
export function builtEntryForDom(){const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),match=/src="\.\/assets\/([\w.-]+\.js)"/.exec(html);if(!match)throw Error('Built application entry script is missing.');const name=match[1],code=readFileSync(new URL('../dist/assets/'+name,import.meta.url),'utf8'),url='http://localhost/rebuild/assets/'+name;const lastExport=code.lastIndexOf('export{'),script=lastExport>=0&&/^export\{[\w$\s,]+\};?\s*$/.test(code.slice(lastExport))?code.slice(0,lastExport):code;return script.replaceAll('import.meta.url',JSON.stringify(url))}
