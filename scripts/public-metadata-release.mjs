// Exact public search/install scope. Existing account and canonical product gates stay separate.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inspectReleaseGate, requiredGates } from "./product-release-gate.mjs";

export const publicMetadataRecordPath = "development/public-metadata-release.json";
export const publicMetadataSourceFiles = [
  "scripts/stage-account-preview.mjs",
  "ui-rebuild/index.html",
  "ui-rebuild/public/app-icon-192.png",
  "ui-rebuild/public/app-icon-512.png",
  "ui-rebuild/public/manifest.webmanifest",
  "ui-rebuild/public/robots.txt",
  "ui-rebuild/public/sitemap.xml",
].sort();
export const publicMetadataEvidencePaths = [
  "development/public-metadata-release.json",
  "scripts/public-metadata-release.mjs",
  "scripts/verify-product-release.mjs",
  "tests/private-production-staging.test.mjs",
  "tests/public-metadata-release.test.mjs",
].sort();
export const trustedPublicMetadataLineage = Object.freeze({
  product: "AdigunFreeDocEditor",
  repository: "HephzibahBehulahHQ/adigunFreeDocEditor",
  authorization: "owner-requested-public-search-chrome-install-2026-12-30",
  scope: "public-homepage-search-and-chrome-pwa",
  ownerInstruction: "finish all",
  baseCommit: "5e51793e95d3b401c08351a3d36dbe5dce6ce778",
  sourceHead: "9b6db9534e445bd713ce5d612c58797a1fbd55d3",
  sourceFiles: publicMetadataSourceFiles,
});
const same = (left, right) => JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());
const git = (root, args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 }).trim();

export function inspectPublicMetadataRelease(root, record, { lineage = trustedPublicMetadataLineage } = {}) {
  const errors = [];
  let pending = [];
  try {
    if (record?.schemaVersion !== 1 || record.kind !== "freedoc-public-metadata-release-2026-12-30") errors.push("Wrong public metadata record kind");
    for (const key of ["product", "repository", "authorization", "scope", "ownerInstruction", "baseCommit", "sourceHead"]) {
      if (record?.[key] !== lineage[key]) errors.push("Public metadata lineage mismatch: " + key);
    }
    if (!Array.isArray(record?.sourceFiles) || !same(record.sourceFiles, lineage.sourceFiles)) errors.push("Public metadata source file list changed");
    const expectedChanges = [...new Set([...lineage.sourceFiles, ...publicMetadataEvidencePaths])].sort();
    if (!Array.isArray(record?.changedPaths) || !same(record.changedPaths, expectedChanges)) errors.push("Public metadata change list changed");
    const actualChanges = git(root, ["diff", "--name-only", "--no-renames", lineage.baseCommit, "HEAD"]).split("\n").filter(Boolean).sort();
    if (!same(actualChanges, record?.changedPaths ?? [])) errors.push("Actual release changes differ from the exact public metadata scope");
    const blobs = record?.sourceBlobs ?? {};
    if (!same(Object.keys(blobs), lineage.sourceFiles)) errors.push("Public metadata blob inventory changed");
    for (const path of lineage.sourceFiles) {
      if (!/^[a-f0-9]{40}$/.test(blobs[path] ?? "")) errors.push("Invalid pinned public metadata blob: " + path);
      else if (git(root, ["rev-parse", "HEAD:" + path]) !== blobs[path]) errors.push("Reviewed public metadata changed: " + path);
    }
    if (record?.canonicalReleaseGatePassed !== false || record?.allOriginalRequiredCIStillRequired !== true) errors.push("Public metadata scope must preserve all original gates");
    const gate = JSON.parse(readFileSync(resolve(root, "development/release-gate.json"), "utf8"));
    const result = inspectReleaseGate(gate, { root });
    pending = [...result.pending].sort();
    if (result.errors.length || result.releaseAllowed || !same(pending, [...requiredGates].sort()) || !same(record?.pendingCanonicalGates ?? [], pending)) errors.push("Canonical product gates must remain pending and unchanged");
  } catch (error) {
    errors.push(error.message);
  }
  return {
    product: lineage.product,
    scopedPublicMetadataAllowed: errors.length === 0,
    canonicalReleaseGatePassed: false,
    pendingCanonicalGates: pending,
    errors,
    limit: "This authorizes only the pinned public search and Chrome install metadata source; product acceptance, account, privacy and backend gates remain unverified and all original CI stays required.",
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const record = JSON.parse(readFileSync(resolve(process.cwd(), publicMetadataRecordPath), "utf8"));
    const result = inspectPublicMetadataRelease(process.cwd(), record);
    console.log(JSON.stringify(result, null, 2));
    if (!result.scopedPublicMetadataAllowed) process.exitCode = 1;
  } catch (error) {
    console.error("Public metadata release scope unavailable: " + error.message);
    process.exitCode = 1;
  }
}
