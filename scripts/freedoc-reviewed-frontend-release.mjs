import{readFileSync,lstatSync,realpathSync}from'node:fs';import{resolve,relative,isAbsolute,sep}from'node:path';import{pathToFileURL}from'node:url';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';import{inspectReleaseGate,requiredGates}from'./product-release-gate.mjs';
export const runtimePaths=['ui-rebuild/index.html','ui-rebuild/src/CinematicEntrance.tsx','ui-rebuild/src/cinematic-entrance.css','ui-rebuild/src/main.tsx','ui-rebuild/src/product-shell.ts'];
const authPaths=new Set(['wrangler.toml','package.json','ui-rebuild/package.json','ui-rebuild/src/AccountDialog.tsx','ui-rebuild/src/PrivateWorkspaceGate.tsx','ui-rebuild/src/accounts.ts','ui-rebuild/src/private-workspace-storage.ts','ui-rebuild/src/useLocalAutosave.ts']);
const hash=b=>createHash('sha256').update(b).digest('hex');
function local(root,path){if(typeof path!=='string'||isAbsolute(path)||path.split(/[\\/]/).includes('..'))throw Error('Unsafe source path');const p=resolve(root,path);if(!realpathSync(p).startsWith(realpathSync(root)+sep)||!lstatSync(p).isFile()||lstatSync(p).isSymbolicLink())throw Error('Nonlocal or nonregular source');return p}
export function sourcePaths(root){return execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}).split('\0').filter(p=>p&&!p.startsWith('development/')&&!p.startsWith('docs/release-proof/')&&!p.startsWith('.work/')).sort()}
export function sourceSnapshot(root,paths=sourcePaths(root)){const files=Object.fromEntries([...paths].sort().map(p=>[p,hash(readFileSync(local(root,p)))]));return{digest:hash(JSON.stringify(files)),fileCount:Object.keys(files).length}}
export function protectedSnapshot(root,paths=sourcePaths(root)){return Object.fromEntries(paths.filter(p=>authPaths.has(p)||p.startsWith('cloudflare/')||p.startsWith('supabase/')).sort().map(p=>[p,hash(readFileSync(local(root,p)))]))}
export function inspectReviewedFrontend(root,record,paths=sourcePaths(root)){
 const errors=[];try{
  if(record.product!=='AdigunFreeDocEditor'||record.repository!=='HephzibahBehulahHQ/adigunFreeDocEditor')errors.push('Foreign product/repository');
  if(record.authorization!=='root-delegated-freedoc-cinematic-2026-12-18'||record.reviewer!=='/root'||record.scope!=='reviewed-frontend-and-local-native-study-only')errors.push('Missing product-specific delegated scope');
  if(record.canonicalReleaseGatePassed!==false||record.liveAccountTested!==false||record.twoUserPrivacyTested!==false||record.allOriginalRequiredCIStillRequired!==true)errors.push('Untruthful gate/auth/CI claim');
  if(record.privatePreview?.projectId!=='appgprj_6b24a368200c8191844a841bb47afdea'||!/^([a-f0-9]{40})$/.test(record.privatePreview?.packageCommit??''))errors.push('Foreign or unpinned preview');
  if(!/^[a-f0-9]{40}$/.test(record.approvedRuntimeSource??''))errors.push('Missing reviewed runtime revision');
  const gateBytes=readFileSync(local(root,'development/release-gate.json'));if(hash(gateBytes)!==record.canonicalGateSHA256)errors.push('Canonical gate record changed');
  const gate=inspectReleaseGate(JSON.parse(gateBytes),{root});if(gate.errors.length||gate.releaseAllowed||JSON.stringify([...gate.pending].sort())!==JSON.stringify([...requiredGates].sort())||JSON.stringify([...record.pendingCanonicalGates??[]].sort())!==JSON.stringify([...requiredGates].sort()))errors.push('Unexpected canonical pending gate set');
  const snapshot=sourceSnapshot(root,paths);if(snapshot.digest!==record.source?.digest||snapshot.fileCount!==record.source?.fileCount)errors.push('Reviewed source changed');
  const protectedFiles=protectedSnapshot(root,paths);if(JSON.stringify(protectedFiles)!==JSON.stringify(record.protectedUnchangedFiles))errors.push('Account/provider/backend baseline changed');
  if(JSON.stringify(Object.keys(record.runtimeHashes??{}).sort())!==JSON.stringify([...runtimePaths].sort()))errors.push('Incomplete runtime scope');
  for(const p of runtimePaths)if(hash(readFileSync(local(root,p)))!==record.runtimeHashes?.[p])errors.push('Reviewed runtime changed: '+p);
 }catch(error){errors.push(error.message)}
 return{product:'AdigunFreeDocEditor',scopedFrontendReleaseAllowed:errors.length===0,canonicalReleaseGatePassed:false,liveAccountTested:false,twoUserPrivacyTested:false,allOriginalRequiredCIStillRequired:true,errors,limit:'Only the exact root-reviewed frontend/local native study source is authorized; every original required CI/publisher/public check still applies. This does not certify pending manual/account/backend/privacy gates.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{const root=process.cwd(),r=inspectReviewedFrontend(root,JSON.parse(readFileSync(resolve(root,'development/root-reviewed-frontend-release.json'),'utf8')));console.log(JSON.stringify(r,null,2));if(!r.scopedFrontendReleaseAllowed)process.exitCode=1}catch(error){console.error(error.message);process.exitCode=1}}
