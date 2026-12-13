import { copyFile, mkdir, readFile, writeFile, rm } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const output = new URL("../.wrangler/account-assets/", import.meta.url);
// Generated deployment output only. Historical browser stores and repository sources stay intact.
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
await import("./stage-rebuild.mjs").then(({stageRebuild})=>stageRebuild(output));
const freshIndex=await readFile(new URL("rebuild/index.html",output),'utf8');
await writeFile(new URL("index.html",output),freshIndex.replace('<head>','<head><base href="/rebuild/">'));
for (const asset of ["product-account-ui.mjs", "product-account-ui.css"]) {
  await copyFile(new URL("cloudflare/" + asset, root), new URL(asset, output));
}

// Public identity assets contain no editor state or legacy editing runtime.
for (const asset of ['.well-known/hb-product.json','assets/hb-official.jpg']) {
  const target=new URL(asset,output);await mkdir(new URL('.',target),{recursive:true});
  await copyFile(new URL(asset,root),target);
}
