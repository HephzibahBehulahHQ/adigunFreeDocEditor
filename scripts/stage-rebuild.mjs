import { copyFile, cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
export async function stageRebuild(output){
 const dest=output instanceof URL?fileURLToPath(output):path.resolve(root,output);
 const source=path.join(root,'ui-rebuild/dist');
 const html=await readFile(path.join(source,'index.html'),'utf8');
 if(!html.includes('adigun-suite-root')||!html.includes('AdigunFreeDocEditor'))throw Error('Fresh workspace build is missing or invalid');
 const capabilities=['shared-workspace','docs-structured-core','docs-native-formatting','docs-named-styles','docs-clipboard','docs-format-painter','docs-paragraph-spacing','docs-find-replace','docs-change-case','docs-history-boundaries','docs-selection-menu','docs-paragraph-shading','docs-paragraph-borders','docs-docx-export','docs-docx-import','workspace-unsaved-close','docs-page-layout','docs-view','docs-page-layout-history','docs-symbols','docs-word-count','sheets-csv','sheets-formula-bounds','sheets-arithmetic','slides-editable-content','slides-live-input','slides-pptx-export','slides-playback','slides-empty-create','slides-history','slides-rich-fonts','slides-paragraph-alignment','slides-shape-objects','office-ribbon-catalogs','pdf-page-edit','sheets-cell-history','sheets-cell-formatting','sheets-range-selection','sheets-clipboard','sheets-autosum','sheets-view','sheets-find-replace','sheets-fill','sheets-remove-duplicates','sheets-sort','sheets-filter','workspace-accounts','tools-navigation','tools-archive','tools-compare','tools-markdown','tools-metadata','pdf-binary-source','tools-pdf-pages','tools-codes','docs-docx-png','docs-picture-insertion'];
 const assetDirectory=path.join(source,'assets');
 const scriptNames=(await readdir(assetDirectory)).filter(name=>name.endsWith('.js'));
 const deliveredCode=(await Promise.all(scriptNames.map(name=>readFile(path.join(assetDirectory,name),'utf8')))).join('\n');
 for(const capability of capabilities){if(capability!=='shared-workspace'&&!deliveredCode.includes(capability))throw Error('Fresh workspace capability marker missing before upload: '+capability)}
 const target=path.join(dest,'rebuild');await mkdir(target,{recursive:true});
 await cp(source,target,{recursive:true});
 await copyFile(path.join(root,'ui-rebuild/README.md'),path.join(target,'README.txt'));
 await writeFile(path.join(target,'release.json'),JSON.stringify({name:'AdigunFreeDocEditor',stage:'Incremental rebuild: structured Docs core; full parity goal remains active',capabilities,sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),path:'/rebuild/'},null,2)+'\n');
 console.log('Staged verified incremental workspace at /rebuild/; existing product remains available.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Provide the existing site staging directory');
 await stageRebuild(process.argv[2]);
}
