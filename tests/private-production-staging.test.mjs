import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,cp,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
test('fresh generated production staging retires stale editing files without touching historical sources',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'adigun-private-stage-'));
 try{
  for(const directory of ['scripts','ui-rebuild/dist/assets','cloudflare','.well-known','assets','.wrangler/account-assets'])await mkdir(path.join(root,directory),{recursive:true});
  for(const name of ['stage-account-preview.mjs','stage-rebuild.mjs'])await cp(new URL('../scripts/'+name,import.meta.url),path.join(root,'scripts',name));
  const stage=await readFile(new URL('../scripts/stage-rebuild.mjs',import.meta.url),'utf8');const capabilities=stage.match(/const capabilities=\[([^;]+)\];/)[1];
  await writeFile(path.join(root,'ui-rebuild/dist/assets/main.js'),capabilities);
  const html='<html><head><script src="./assets/main.js"></script></head><body><main id="adigun-suite-root">AdigunFreeDocEditor</main></body></html>';
  await writeFile(path.join(root,'ui-rebuild/dist/index.html'),html);await writeFile(path.join(root,'ui-rebuild/README.md'),'fresh');
  for(const name of ['manifest.webmanifest','app-icon-192.png','app-icon-512.png','sitemap.xml','robots.txt'])await writeFile(path.join(root,'ui-rebuild/dist',name),'public metadata fixture');
  for(const name of ['product-account-ui.mjs','product-account-ui.css'])await writeFile(path.join(root,'cloudflare',name),'account preserved');
  for(const asset of ['.well-known/hb-product.json','assets/hb-official.jpg','company-footer.js','suite-preferences.js'])await writeFile(path.join(root,asset),'public identity');
  await writeFile(path.join(root,'app.js'),'historical source');await writeFile(path.join(root,'.wrangler/account-assets/app.js'),'stale unsafe output');await writeFile(path.join(root,'.wrangler/account-assets/slides.html'),'stale HTML');
  execFileSync('git',['init','-q'],{cwd:root});execFileSync('git',['-c','user.name=Codex','-c','user.email=codex@users.noreply.github.com','commit','--allow-empty','-qm','fixture'],{cwd:root});
  execFileSync(process.execPath,['scripts/stage-account-preview.mjs'],{cwd:root});
  const output=path.join(root,'.wrangler/account-assets');const names=await readdir(output);assert.ok(!names.includes('app.js'));assert.ok(!names.includes('slides.html'));assert.ok(!names.includes('sheets.html'));assert.ok(!names.includes('pdf.html'));
  assert.equal(await readFile(path.join(output,'index.html'),'utf8'),html.replace('<head>','<head><base href="/rebuild/">'));
  assert.equal(await readFile(path.join(output,'rebuild/index.html'),'utf8'),html);assert.equal(await readFile(path.join(output,'product-account-ui.mjs'),'utf8'),'account preserved');assert.equal(await readFile(path.join(root,'app.js'),'utf8'),'historical source');
  for(const name of ['company-footer.js','suite-preferences.js'])assert.equal(await readFile(path.join(output,name),'utf8'),'public identity');
 }finally{await rm(root,{recursive:true,force:true})}
});
