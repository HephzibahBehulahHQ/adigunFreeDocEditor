// Separate 20 December account authority. Never modifies/reuses the old frontend record.
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {inspectReleaseGate,requiredGates} from './product-release-gate.mjs';
export const accountRecordPath='development/account-maintenance-release.json';
export const accountAuthorization='owner-directed-freedoc-account-maintenance-2026-12-20';
export const accountBaseline='ccae7ca2bcb3a39eaf9d4cbf68f65bacfe8512bd';
export const installedMigrationSHA256='cd2f479b64cfba24238970a6df71c01893aa082aaa6542d0db0ada996dce244f';
export const installedMigrationPath='supabase/migrations/DRAFT_20261220_private_cloud.sql';
export const immutableOldPaths=['scripts/freedoc-reviewed-frontend-release.mjs','scripts/freedoc-reviewed-frontend-release.test.mjs','scripts/product-release-gate.mjs','development/root-reviewed-frontend-release.json','development/release-gate.json'];
export const accountAllowedPaths=[
  ".github/workflows/cloudflare-worker.yml",
  ".github/workflows/test.yml",
  "cloudflare/account.mjs",
  "cloudflare/index.mjs",
  "cloudflare/native-cloud-format.mjs",
  "cloudflare/private-cloud.mjs",
  "development/account-maintenance-release.json",
  "docs/ACCOUNT-RELEASE-AUTHORIZATION.md",
  "docs/ACCOUNT-ROLLOUT.md",
  "docs/FEATURE_MATRIX.md",
  "docs/PRIVATE-CLOUD-INSTALLATION.md",
  "docs/REPOSITORY_INVENTORY.json",
  "scripts/account-maintenance-release.mjs",
  "scripts/account-maintenance-release.test.mjs",
  "scripts/prepare-account-release-record.mjs",
  "scripts/stage-account-preview.mjs",
  "scripts/test-private-cloud-sql.py",
  "scripts/verify-product-release.mjs",
  "supabase/migrations/DRAFT_20261220_private_cloud.sql",
  "supabase/private-cloud-preflight.sql",
  "tests/browser-classic-account-lifecycle.mjs",
  "tests/private-cloud-isolation.sql",
  "tests/private-cloud-worker.test.mjs",
  "tests/product-account-worker.test.mjs",
  "tests/product-verification-resume.test.mjs",
  "ui-rebuild/src/AccountDialog.tsx",
  "ui-rebuild/src/AccountProfile.tsx",
  "ui-rebuild/src/PrivateCloudDialog.tsx",
  "ui-rebuild/src/PrivateWorkspaceGate.tsx",
  "ui-rebuild/src/SaveFileDialog.tsx",
  "ui-rebuild/src/account-copy.ts",
  "ui-rebuild/src/accounts.test.ts",
  "ui-rebuild/src/accounts.ts",
  "ui-rebuild/src/main.tsx",
  "ui-rebuild/src/manual-document-save.test.ts",
  "ui-rebuild/src/manual-document-save.ts",
  "ui-rebuild/src/native-file-save.test.ts",
  "ui-rebuild/src/native-file-save.ts",
  "ui-rebuild/src/private-cloud.test.ts",
  "ui-rebuild/src/private-cloud.ts",
  "ui-rebuild/src/save-file-dialog.css",
  "ui-rebuild/src/style.css",
  "ui-rebuild/index.html",
  "ui-rebuild/public/_headers",
  "ui-rebuild/public/app-icon-192.png",
  "ui-rebuild/public/app-icon-512.png",
  "ui-rebuild/public/manifest.webmanifest",
  "ui-rebuild/tests/browser-account-compact-rollout.mjs",
  "ui-rebuild/tests/browser-account-verification-resume.mjs",
  "ui-rebuild/tests/browser-codes.mjs",
  "ui-rebuild/tests/browser-docs-bookmarks.mjs",
  "ui-rebuild/tests/browser-docs-breaks.mjs",
  "ui-rebuild/tests/browser-docs-caption-settings.mjs",
  "ui-rebuild/tests/browser-docs-docx-roundtrip.mjs",
  "ui-rebuild/tests/browser-docs-font-settings.mjs",
  "ui-rebuild/tests/browser-docs-font-strike.mjs",
  "ui-rebuild/tests/browser-docs-font-style.mjs",
  "ui-rebuild/tests/browser-docs-footnote-settings.mjs",
  "ui-rebuild/tests/browser-docs-fullscreen.mjs",
  "ui-rebuild/tests/browser-docs-left-indent.mjs",
  "ui-rebuild/tests/browser-docs-links.mjs",
  "ui-rebuild/tests/browser-docs-page-color.mjs",
  "ui-rebuild/tests/browser-docs-paragraph-settings.mjs",
  "ui-rebuild/tests/browser-docs-pictures.mjs",
  "ui-rebuild/tests/browser-docs-text-settings.mjs",
  "ui-rebuild/tests/browser-docs-view.mjs",
  "ui-rebuild/tests/browser-file-menu.mjs",
  "ui-rebuild/tests/browser-interface-preferences.mjs",
  "ui-rebuild/tests/browser-local-autosave.mjs",
  "ui-rebuild/tests/browser-local-file-save.mjs",
  "ui-rebuild/tests/browser-manual-save.mjs",
  "ui-rebuild/tests/browser-native-account-lifecycle.mjs",
  "ui-rebuild/tests/browser-pdf-annotations.mjs",
  "ui-rebuild/tests/browser-pdf-find.mjs",
  "ui-rebuild/tests/browser-pdf-form-editing.mjs",
  "ui-rebuild/tests/browser-pdf-hierarchy.mjs",
  "ui-rebuild/tests/browser-pdf-history.mjs",
  "ui-rebuild/tests/browser-pdf-interface.mjs",
  "ui-rebuild/tests/browser-pdf-note-move.mjs",
  "ui-rebuild/tests/browser-pdf-notes.mjs",
  "ui-rebuild/tests/browser-pdf-oval.mjs",
  "ui-rebuild/tests/browser-pdf-ribbon.mjs",
  "ui-rebuild/tests/browser-pdf-squiggly.mjs",
  "ui-rebuild/tests/browser-pdf-text-markup.mjs",
  "ui-rebuild/tests/browser-pdf-text-selection.mjs",
  "ui-rebuild/tests/browser-pdf-tools.mjs",
  "ui-rebuild/tests/browser-pdf.mjs",
  "ui-rebuild/tests/browser-pptx-open.mjs",
  "ui-rebuild/tests/browser-private-workspaces.mjs",
  "ui-rebuild/tests/browser-ribbon-layout.mjs",
  "ui-rebuild/tests/browser-sheets-alignment-settings.mjs",
  "ui-rebuild/tests/browser-sheets-borders.mjs",
  "ui-rebuild/tests/browser-sheets-cache-publication.mjs",
  "ui-rebuild/tests/browser-sheets-clear.mjs",
  "ui-rebuild/tests/browser-sheets-context.mjs",
  "ui-rebuild/tests/browser-sheets-duplicates-format.mjs",
  "ui-rebuild/tests/browser-sheets-fill-format.mjs",
  "ui-rebuild/tests/browser-sheets-format-dialog.mjs",
  "ui-rebuild/tests/browser-sheets-format-settings.mjs",
  "ui-rebuild/tests/browser-sheets-format.mjs",
  "ui-rebuild/tests/browser-sheets-galleries.mjs",
  "ui-rebuild/tests/browser-sheets-insert-rows.mjs",
  "ui-rebuild/tests/browser-sheets-native-clipboard.mjs",
  "ui-rebuild/tests/browser-sheets-number-settings.mjs",
  "ui-rebuild/tests/browser-sheets-paste-values.mjs",
  "ui-rebuild/tests/browser-sheets-sort-format.mjs",
  "ui-rebuild/tests/browser-sheets-typed-clear.mjs",
  "ui-rebuild/tests/browser-sheets-typed-if.mjs",
  "ui-rebuild/tests/browser-sheets-ui-audit.mjs",
  "ui-rebuild/tests/browser-sheets.mjs",
  "ui-rebuild/tests/browser-slides-arrange.mjs",
  "ui-rebuild/tests/browser-slides-clean-canvas.mjs",
  "ui-rebuild/tests/browser-slides-clipboard.mjs",
  "ui-rebuild/tests/browser-slides-design.mjs",
  "ui-rebuild/tests/browser-slides-duplicate.mjs",
  "ui-rebuild/tests/browser-slides-font-apply.mjs",
  "ui-rebuild/tests/browser-slides-gradient.mjs",
  "ui-rebuild/tests/browser-slides-held-import-guards.mjs",
  "ui-rebuild/tests/browser-slides-layouts.mjs",
  "ui-rebuild/tests/browser-slides-page-setup.mjs",
  "ui-rebuild/tests/browser-slides-paragraph-apply.mjs",
  "ui-rebuild/tests/browser-slides-safe-overflow.mjs",
  "ui-rebuild/tests/browser-slides-shape-style.mjs",
  "ui-rebuild/tests/browser-slides-show-setup.mjs",
  "ui-rebuild/tests/browser-slides-text-boxes.mjs",
  "ui-rebuild/tests/browser-slides-text-settings.mjs",
  "ui-rebuild/tests/browser-slides-vertical-align.mjs",
  "ui-rebuild/tests/browser-slides-visibility.mjs",
  "ui-rebuild/tests/browser-slides.mjs",
  "ui-rebuild/tests/browser-studio.mjs",
  "ui-rebuild/tests/browser-xlsx-inert-protection.mjs",
  "ui-rebuild/tests/browser-xlsx-open.mjs",
  "ui-rebuild/tests/fixtures/manual-save-actions.mjs",
  "ui-rebuild/tests/fixtures/native-account-server.mjs",
  "ui-rebuild/tests/fixtures/workspace-seed.mjs",
  "ui-rebuild/tests/workspace-account.test.mjs",
  "ui-rebuild/tests/workspace-autosum.test.mjs",
  "ui-rebuild/tests/workspace-close.test.mjs",
  "ui-rebuild/tests/workspace-compare.test.mjs",
  "ui-rebuild/tests/workspace-csv.test.mjs",
  "ui-rebuild/tests/workspace-layout.test.mjs",
  "ui-rebuild/tests/workspace-markdown.test.mjs",
  "ui-rebuild/tests/workspace-sheet-duplicates.test.mjs",
  "ui-rebuild/tests/workspace-sheet-fill.test.mjs",
  "ui-rebuild/tests/workspace-sheet-filter.test.mjs",
  "ui-rebuild/tests/workspace-sheet-find.test.mjs",
  "ui-rebuild/tests/workspace-sheet-history.test.mjs",
  "ui-rebuild/tests/workspace-sheet-sort.test.mjs",
  "ui-rebuild/tests/workspace-sheet-view.test.mjs",
  "ui-rebuild/tests/workspace-tools.test.mjs",
  "ui-rebuild/tests/workspace.test.mjs",
  "wrangler.toml"
];
export const defaultAccountPolicy=Object.freeze({baseline:accountBaseline,allowedPaths:accountAllowedPaths,migrationPath:installedMigrationPath,migrationHash:installedMigrationSHA256,immutablePaths:immutableOldPaths});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const sorted=values=>[...values].sort();
const equal=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b));
function git(root,args){return execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']}).trimEnd()}
function zeroPaths(text){return text.split('\0').filter(Boolean)}
function local(root,path){if(typeof path!=='string'||!path||isAbsolute(path)||path.includes('\\')||path.split('/').some(v=>['.','..',''].includes(v)))throw Error('Unsafe/noncanonical path');const full=resolve(root,path),rel=relative(realpathSync(root),realpathSync(full));if(rel.startsWith('..')||isAbsolute(rel)||!lstatSync(full).isFile()||lstatSync(full).isSymbolicLink())throw Error('Nonregular or nonlocal tracked source');return full}
export function trackedAccountSource(root){const entries=zeroPaths(git(root,['ls-files','--stage','-z']));return entries.map(entry=>{const [metadata,path]=entry.split('\t');const [mode,,stage]=metadata.split(' ');if(!['100644','100755'].includes(mode)||stage!=='0')throw Error('Gitlink, symlink or conflicted index');return {path,mode}}).filter(v=>v.path!==accountRecordPath).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)}
export function accountSnapshot(root){const entries=trackedAccountSource(root),hash=createHash('sha256');for(const {path,mode}of entries){const bytes=readFileSync(local(root,path));hash.update(JSON.stringify({mode,path,bytes:bytes.length,sha256:sha(bytes)})+'\n')}return {files:entries.map(x=>x.path),sourceDigest:hash.digest('hex'),fileCount:entries.length}}
export function inspectAccountMaintenance(root,record,{policy=defaultAccountPolicy}={}){
 const errors=[];let snapshot,pending=[];
 try{
  if(realpathSync(git(root,['rev-parse','--show-toplevel']))!==realpathSync(root))throw Error('Verifier root must be the actual Git worktree root');
  if(record?.schemaVersion!==1||record.kind!=='freedoc-account-maintenance-2026-12-20'||record.product!=='AdigunFreeDocEditor'||record.repository!=='HephzibahBehulahHQ/adigunFreeDocEditor'||record.authorization!==accountAuthorization||record.scope!=='bounded-account-runtime-with-cloud-off')throw Error('Wrong record kind, product or account authority; legacy token is not accepted');
  if(record.ownerInstruction!=='every one should deploy and merge ans make live'||record.runtimeCloudActivation!==false||record.providerSettingsChanged!==false||record.deploymentAppliesSchema!==false||record.liveAccountTested!==false||record.twoUserPrivacyTested!==false||record.canonicalReleaseGatePassed!==false||record.allOriginalRequiredCIStillRequired!==true)throw Error('Untruthful scope, activation or acceptance claims');
  if(record.baselineCommit!==policy.baseline)throw Error('Untrusted baseline');
  for(const name of ['baselineCommit','candidateSourceCommit','candidateParent'])if(!/^[a-f0-9]{40}$/.test(record[name]??''))throw Error('Missing pinned Git provenance');
  git(root,['cat-file','-e',record.baselineCommit+'^{commit}']);git(root,['cat-file','-e',record.candidateSourceCommit+'^{commit}']);
  git(root,['merge-base','--is-ancestor',record.baselineCommit,record.candidateSourceCommit]);git(root,['merge-base','--is-ancestor',record.candidateSourceCommit,'HEAD']);
  if(git(root,['rev-parse',record.candidateSourceCommit+'^1'])!==record.candidateParent)throw Error('Wrong candidate parent');
  if(!zeroPaths(git(root,['ls-files','-z','--',accountRecordPath])).includes(accountRecordPath))throw Error('Account approval record must be tracked');
  const dirty=zeroPaths(git(root,['diff','--name-only','-z','HEAD','--']));if(dirty.length)throw Error('Tracked source/record has uncommitted changes');
  const extra=zeroPaths(git(root,['ls-files','--others','--exclude-standard','-z']));if(extra.length)throw Error('Untracked source or runtime exists: '+extra[0]);
  const ignoredRuntime=zeroPaths(git(root,['ls-files','--others','--ignored','--exclude-standard','-z','--','cloudflare','ui-rebuild/src','ui-rebuild/public','scripts','.github','supabase'])).filter(p=>!p.includes('/__pycache__/'));
  if(ignoredRuntime.length)throw Error('Ignored untracked runtime exists: '+ignoredRuntime[0]);
  snapshot=accountSnapshot(root);
  if(!Array.isArray(record.files)||new Set(record.files).size!==record.files.length||!equal(record.files,snapshot.files)||record.fileCount!==snapshot.fileCount)throw Error('Incomplete or extra tracked-source inventory');
  if(record.sourceDigest!==snapshot.sourceDigest)throw Error('Exact reviewed source digest changed');
  const actualChanges=zeroPaths(git(root,['diff','--name-only','--no-renames','-z',record.baselineCommit,'HEAD','--']));
  if(!Array.isArray(record.changedPaths)||new Set(record.changedPaths).size!==record.changedPaths.length||!equal(actualChanges,record.changedPaths)||actualChanges.some(p=>!policy.allowedPaths.includes(p)))throw Error('Actual Git change scope differs from the exact account allowlist/record');
  const later=zeroPaths(git(root,['diff','--name-only','--no-renames','-z',record.candidateSourceCommit,'HEAD','--'])).filter(p=>p!==accountRecordPath);if(later.length)throw Error('Source changed after pinned candidate; approval-only commits required');
  for(const path of policy.immutablePaths){if(!readFileSync(local(root,path)).equals(Buffer.from(execFileSync('git',['show',record.baselineCommit+':'+path],{cwd:root,maxBuffer:16*1024*1024}))))throw Error('Old frontend policy/record or canonical gates changed');}
  if(/^\s*PRIVATE_CLOUD_ENABLED\s*=/m.test(readFileSync(local(root,'wrangler.toml'),'utf8')))throw Error('Cloud activation flag must remain absent/OFF for this authority');
  const receipt=record.databaseReceipt;if(receipt?.project!=='fqcbfnktdvqojyezxeis'||receipt.version!=='20261220090141'||receipt.name!=='adigunfreedoceditor_private_cloud_profiles'||receipt.sqlSHA256!==policy.migrationHash||receipt.installedBy!=='/root'||receipt.status!=='installed-schema-only'||sha(readFileSync(local(root,policy.migrationPath)))!==policy.migrationHash)throw Error('Installed schema receipt/source mismatch');
  const gate=inspectReleaseGate(JSON.parse(readFileSync(local(root,'development/release-gate.json'),'utf8')),{root});pending=gate.pending;
  if(gate.errors.length||gate.releaseAllowed||!equal(pending,requiredGates)||!equal(record.pendingCanonicalGates??[],requiredGates))throw Error('Canonical13 pending gates were altered or misrepresented');
 }catch(error){errors.push(error.message)}
 const candidateValid=errors.length===0;
 if(record?.review?.status!=='root-source-reviewed'||record.review.reviewer!=='/root')errors.push('New account source awaits exact root review; old frontend approval cannot substitute');
 return {product:'AdigunFreeDocEditor',candidateValid,scopedAccountReleaseAllowed:errors.length===0,canonicalReleaseGatePassed:false,liveAccountTested:false,twoUserPrivacyTested:false,allOriginalRequiredCIStillRequired:true,sourceDigest:snapshot?.sourceDigest,fileCount:snapshot?.fileCount,pendingCanonicalGates:pending,errors,limit:'Only this newly reviewed exact bounded account source with cloud OFF; existing CI remains required. Installed SQL is not proof of hosted account/privacy acceptance.'};
}

