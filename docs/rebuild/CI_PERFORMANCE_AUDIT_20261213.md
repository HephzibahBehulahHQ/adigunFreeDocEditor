# CI performance audit — 2026-12-13

Read-only audit; no pipeline, billing, visibility, cache or artifact changes were made. Apply no optimization while the current runtime publication queue is in progress. The goal remains conventional editor functionality with every existing validation gate intact.

## Measured baseline

Successful production [run49064355360](https://github.com/HephzibahBehulahHQ/adigunFreeDocEditor/actions/runs/49064355360) took16m33s. Its first aggregate build/verification step took879s: build about18s, unit commands about211s and serial browser commands about639s. Production account checks took53s, independent readers9s and deployment17s. Successful validation [run49065188756](https://github.com/HephzibahBehulahHQ/adigunFreeDocEditor/actions/runs/49065188756) took17m23s. Build caching alone would address only a small part of that time.

The audited combined candidate has88 browser commands, the current unit commands/82 source test files, independent readers and eight production account profiles. These are candidate inventory observations, not a promise of full editor/WPS acceptance. A future manifest must derive and check its coverage against the actual source rather than freeze those counts as the product grows.

## Proposal for later review

Use two isolated browser jobs and a unit/legacy job on the existing standard `ubuntu-latest` runner class. Commands stay serial within each browser job. Each job builds the same pinned event source locally; avoid distributed build/work artifacts and new caches. Keep CodeQL and the current-head checks unchanged. Preserve the required `validate` job as an always-running aggregate that accepts only success from every required dependency; skipped, cancelled and failed jobs must refuse acceptance.

A deterministic checked manifest must account for every existing unit/browser/reader/account command. Reject missing, duplicate or orphan entries; explicitly preserve ordering where outputs are shared. Co-locate each independent reader with its producing browser. If a reader also needs model-generated files, regenerate the small exact model producers rather than skip assertions or read unrelated stale files. Preserve the existing production-trials flag distinctions and reader-after-producer order in both workflows, including readers that inspect account-profile outputs after the production build.

Do not parallelize browser commands inside the same runner without solving their actual conflicts:22 tests share port4173, nine share4185 and six each share4177/4183; there are additional development-server collisions. Shared output directories can also overwrite evidence. Separate jobs provide isolation without weakening the tests.

Worker publication must retain the same all-success gate before final production-trials build/account checks, staging/classic-route checks, deployment and exact live source/asset verification. Keep a single production publisher and verify candidate/merge-tree identity. Required validation cannot be replaced by a fabricated successful status or an unchecked artifact.

## Free usage and evidence

The repository artifact API listed30 unexpired artifacts totalling1061.73MiB at audit, often28–44MiB each despite one-day retention. This is a repository observation, not an organization-wide billing/quota measurement. Do not delete existing evidence, change spending/visibility or add paid capacity. Sharding adds setup/build runner time and requires a measured storage/evidence plan; shorter elapsed time is plausible, not established. Preserve existing evidence coverage and avoid duplicated outputs.

Before adoption, validate exact command inventory equivalence, deliberate failure/skipped/cancelled dependency rejection, reader input provenance/order, production account behavior, artifact/storage impact and serialized actual publication. Record measured before/after walltime and remaining limits. Root owns any implementation and normal checked review; this document grants no bypass or new approval.
