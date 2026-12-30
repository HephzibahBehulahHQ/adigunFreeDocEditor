// Record-kind dispatch is fixed by product-owned paths, never by a user-selected token.
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {accountRecordPath,inspectAccountMaintenance} from './account-maintenance-release.mjs';
import {inspectReviewedFrontend} from './freedoc-reviewed-frontend-release.mjs';
import {publicMetadataRecordPath,inspectPublicMetadataRelease} from './public-metadata-release.mjs';
export function inspectProductRelease(root){
 if(existsSync(resolve(root,publicMetadataRecordPath))){
  const publicMetadata=inspectPublicMetadataRelease(root,JSON.parse(readFileSync(resolve(root,publicMetadataRecordPath),'utf8')));
  if(publicMetadata.scopedPublicMetadataAllowed)return publicMetadata;
 }
 if(existsSync(resolve(root,accountRecordPath)))return inspectAccountMaintenance(root,JSON.parse(readFileSync(resolve(root,accountRecordPath),'utf8')));
 return inspectReviewedFrontend(root,JSON.parse(readFileSync(resolve(root,'development/root-reviewed-frontend-release.json'),'utf8')));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{const result=inspectProductRelease(process.cwd());console.log(JSON.stringify(result,null,2));if(!(result.scopedPublicMetadataAllowed??result.scopedAccountReleaseAllowed??result.scopedFrontendReleaseAllowed))process.exitCode=1}catch(error){console.error(error.message);process.exitCode=1}}
