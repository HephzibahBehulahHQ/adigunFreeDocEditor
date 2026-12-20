# Separate account-maintenance release authority · 20 December

This product's old frontend/local-study approval is retained byte-for-byte, together with its original verifier/tests and canonical13pending-gate record. It does not authorise the new account/provider/backend source changes.

The owner separately instructed **“every one should deploy and merge ans make live”** for the current24product account rollout. The new record is `development/account-maintenance-release.json`; it uses a distinct account authority and remains **pending root review** until the primary integrator reviews the exact candidate. No delegated agent may mark it reviewed on the owner's behalf. Approval is a scoped release decision; it does not certify real email, cloud activation, two-user privacy or the13pending acceptance outcomes.

## What the new verifier binds

- Hardcoded trusted baseline `ccae7ca2bcb3a39eaf9d4cbf68f65bacfe8512bd`, an existing pinned candidate-source commit and its actual first parent, with baseline→candidate→HEAD ancestry checked against Git.
- The complete tracked regular-file inventory, including old frontend approval and canonical gate files. Only the new self-record is excluded from the source digest. No broad development/docs exclusions, gitlinks, symlinks or unresolved stages.
- Exact source content **and Git modes**, using per-file digest/byte length in a framed manifest digest.
- Actual `git diff` paths from baseline to HEAD equal the declared changes and fall within the new explicit account path allowlist. Extra commits after the pinned candidate may change only the new approval record.
- Clean tracked source/record; untracked files rejected; ignored untracked code under runtime roots rejected. Normal ignored build/dependency output is not treated as tracked source.
- Old frontend policy/record/tests and canonical gate bytes unchanged from baseline. The new record cannot borrow the old frontend authorization token.
- Cloud activation flag absent/OFF; installed database receipt pinned to actual reviewed schema SHA/version, with no migration execution by the deployment. Real-account/privacy claims stay false; all13canonical gates stay pending.

`verify-product-release.mjs` chooses record kind from a fixed product-owned file path, not an authorization string inside arbitrary data. If a new account record exists, the old frontend path is not a fallback for a failed new-account check. Required CI/publisher checks remain in place. Workflow checkouts fetch full history so provenance checks can run; the publisher verifies exact scope before work and immediately before deployment.

## Review and sealing sequence

Commit the bounded candidate source, then run `node scripts/prepare-account-release-record.mjs` once. It creates a pending record only and refuses to overwrite an existing one. Commit that record; its source digest includes every other tracked file. Source checks can distinguish a structurally valid candidate from actual release permission; the CLI exits unsuccessful while root review remains pending.

Root reviews actual diff, complete inventory/digest, baseline/candidate/parent, immutable old files, database receipt, tests and unresolved acceptance. If root approves this exact source, root changes only the new record's review to `root-source-reviewed` with reviewer `/root` and commits that decision. The guard accepts only clean committed approval records. Any later source change requires a new pinned candidate and fresh root review; refreshing an old frontend fingerprint is not an alternative.

FreeDoc merge is still held until independent feature PRs523–526 have a coordinated finalmain/deployment state. Their changes must be preserved. If they change the trusted baseline/current source, integrate and regenerate a newly reviewed record; do not loosen the scope allowlist or ignore resulting differences to force a release.

The schema is centrally installed as version20261220090141. Cloud remains OFF and hosted2accountHTTP/mail checks remain pending. See [installation and rollback](PRIVATE-CLOUD-INSTALLATION.md).
