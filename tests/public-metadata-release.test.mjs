import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { inspectPublicMetadataRelease, publicMetadataEvidencePaths, publicMetadataSourceFiles, trustedPublicMetadataLineage } from "../scripts/public-metadata-release.mjs";
import { requiredGates } from "../scripts/product-release-gate.mjs";

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "freedoc-public-metadata-"));
  const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  const write = (path, value) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), value); };
  git("init", "--quiet");
  git("config", "user.name", "Release fixture");
  git("config", "user.email", "release-fixture@example.test");
  write("development/release-gate.json", JSON.stringify({ schemaVersion: 1, product: "AdigunFreeDocEditor", gates: requiredGates.map(id => ({ id, status: "pending", verification: "manual", note: "Public metadata release leaves this gate pending." })) }));
  write("README.md", "base\n");
  git("add", "-A"); git("commit", "--quiet", "-m", "base");
  const baseCommit = git("rev-parse", "HEAD");
  for (const path of publicMetadataSourceFiles) write(path, "pinned source: " + path + "\n");
  git("add", "-A"); git("commit", "--quiet", "-m", "public metadata");
  const sourceHead = git("rev-parse", "HEAD");
  const lineage = { ...trustedPublicMetadataLineage, baseCommit, sourceHead };
  const sourceBlobs = Object.fromEntries(publicMetadataSourceFiles.map(path => [path, git("rev-parse", "HEAD:" + path)]));
  const evidencePaths = publicMetadataEvidencePaths;
  const changedPaths = [...new Set([...publicMetadataSourceFiles, ...evidencePaths])].sort();
  const record = {
    schemaVersion: 1,
    kind: "freedoc-public-metadata-release-2026-12-30",
    product: "AdigunFreeDocEditor",
    repository: "HephzibahBehulahHQ/adigunFreeDocEditor",
    authorization: "owner-requested-public-search-chrome-install-2026-12-30",
    scope: "public-homepage-search-and-chrome-pwa",
    ownerInstruction: "finish all",
    baseCommit,
    sourceHead,
    sourceFiles: publicMetadataSourceFiles,
    sourceBlobs,
    changedPaths,
    canonicalReleaseGatePassed: false,
    pendingCanonicalGates: [...requiredGates].sort(),
    allOriginalRequiredCIStillRequired: true,
  };
  write(publicMetadataEvidencePaths[0], JSON.stringify(record, null, 2) + "\n");
  for (const path of evidencePaths.slice(1)) write(path, "release-scope evidence\n");
  git("add", "-A"); git("commit", "--quiet", "-m", "bind exact public metadata scope");
  return { root, record, git, lineage, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test("permits only the pinned public metadata scope and keeps canonical gates pending", () => {
  const f = fixture();
  try {
    const result = inspectPublicMetadataRelease(f.root, f.record, { lineage: f.lineage });
    assert.equal(result.scopedPublicMetadataAllowed, true);
    assert.equal(result.canonicalReleaseGatePassed, false);
    assert.equal(result.pendingCanonicalGates.length, 13);
  } finally { f.cleanup(); }
});

test("rejects changed metadata, hidden runtime changes, tampered path lists and false gate claims", () => {
  const f = fixture();
  try {
    assert.equal(inspectPublicMetadataRelease(f.root, { ...f.record, changedPaths: [] }, { lineage: f.lineage }).scopedPublicMetadataAllowed, false);
    assert.equal(inspectPublicMetadataRelease(f.root, { ...f.record, canonicalReleaseGatePassed: true }, { lineage: f.lineage }).scopedPublicMetadataAllowed, false);
    const changed = { ...f.record, sourceBlobs: { ...f.record.sourceBlobs, "ui-rebuild/index.html": "0".repeat(40) } };
    assert.equal(inspectPublicMetadataRelease(f.root, changed, { lineage: f.lineage }).scopedPublicMetadataAllowed, false);
    const runtime = join(f.root, "ui-rebuild/src/runtime.ts");
    mkdirSync(dirname(runtime), { recursive: true });
    writeFileSync(runtime, "out of scope\n");
    f.git("add", "-A"); f.git("commit", "--quiet", "-m", "out of scope");
    assert.equal(inspectPublicMetadataRelease(f.root, f.record, { lineage: f.lineage }).scopedPublicMetadataAllowed, false);
  } finally { f.cleanup(); }
});
