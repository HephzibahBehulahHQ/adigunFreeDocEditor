# Private cloud/profile installation handoff

**Current status: schema installed centrally by root; runtime remains OFF and merge remains held.** Do not replay the draft migration or treat the original fresh-install sequence below as permission to rerun it.

## Recorded central installation receipt

Root reported applying the exact reviewed SQL SHA-256 `cd2f479b64cfba24238970a6df71c01893aa082aaa6542d0db0ada996dce244f` to the intended Supabase project `fqcbfnktdvqojyezxeis`, migration version **20261220090141**, name **adigunfreedoceditor_private_cloud_profiles**. The pre-existing account baseline was recorded in provider history as **20261123234945**; it was not replayed. The draft source file remains unchanged so its reviewed checksum is reproducible.

Root's read-only preflight passed before installation. Reported post-install checks: both new tables have RLS enabled; direct SELECT is denied to `anon` and `authenticated`; only `anon` has EXECUTE on the new proof/session-gated Worker RPC, with `authenticated` denied; actual database wrong-proof invocation returned `unauthorized`. These are schema/grant checks, **not hosted two-user HTTP or production email acceptance**. Root reported no changes to existing data, shared Auth or provider settings. `PRIVATE_CLOUD_ENABLED` is still absent/OFF; account PR532 remains held for unrelated feature integration. Do not reapply the draft now that its objects exist; collision failure is expected and must not be bypassed.

The remaining instructions describe the reviewed installation/rollback contract and future isolated-environment setup. This is a product-local handoff for the integrator's review. Existing Supabase baseline account tables, Worker proof and authentication settings must not be re-created, re-keyed or replayed. Never run blanket `supabase db push`, repair shared migration history, print secret values or request passwords/tokens in chat.

## Exact scope and prerequisites

Target production namespace: `adigunfreedoceditor_private`. New objects: `cloud_projects`, index `cloud_projects_owner`, `cloud_profiles`, public RPC `adigunfreedoceditor_private_cloud(text,uuid,uuid,text,uuid,integer,jsonb)`. No other product schema or shared Auth setting is altered. Existing product membership, verified-session rows and proof hash are prerequisites.

Product-local files:

- `supabase/private-cloud-preflight.sql`: read-only namespace/proof-presence/name-collision checks; no proof/subject/content values returned.
- `supabase/migrations/DRAFT_20261220_private_cloud.sql`: additive transaction; defaults to fail on object collision. Draft filename deliberately not an assigned shared-history migration version.
- `cloudflare/private-cloud.mjs` and `cloudflare/native-cloud-format.mjs`: same-origin API, bounded body/model/source data, independent server identity and quota checks.
- `cloudflare/account.mjs`: verified provider subject/session included in new sealed account cookies. Older cookies cannot use the new cloud endpoint; existing encrypted device records remain usable.
- `scripts/test-private-cloud-sql.py` / `tests/private-cloud-isolation.sql`: actual disposable PostgreSQL16 grants/proof/session/ownership checks. This fixture creates synthetic Auth scaffolding and MUST NEVER be run on the real project.

The API uses existing server-only binding names `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ACCOUNT_SECRET`, `ACCOUNT_RPC_PROOF`, `ACCOUNT_LIMITER`. Do not show their values. No service-role key, global Auth change or paid service is required by this code. Confirm the existing deployment actually owns those bindings through approved provider tooling, without extracting them. Existing membership/session RPCs must still pass actual sign-in.

## Installation sequence

1. Coordinate FreeDoc feature PRs523–526 and the final main SHA/deployment, then integrate account PR532 without replacing their changes. Re-run changed/required checks against the resulting source.
2. An authorised provider connection must identify the intended Supabase project and current shared migration history. Record project identity, target schema and collision results only. Root currently has no connected installation tool; that is an operational prerequisite, not a request for user secrets.
3. Run **only** `supabase/private-cloud-preflight.sql` read-only first. Any failed prerequisite/collision stops installation. Inspect existing objects through authorised metadata if a collision occurs; do not use `IF NOT EXISTS` to hide it or drop data.
4. Review the exact draft migration and assign a new unique migration version following the actual current history. Execute that one reviewed additive transaction through the existing authorised migration mechanism. Do not reapply `20261123003016_adigunfreedoceditor_product_accounts.sql`; it is used only in the disposable test harness to reconstruct prerequisites.
5. Keep `PRIVATE_CLOUD_ENABLED` absent/off in production. Review the normal Worker build/publisher and schema version receipts. Never claim database installation from a successful frontend deployment.
6. Complete isolated hosted acceptance before broad activation. A preview must own its own reviewed account/cloud namespace and secrets; this production SQL does not create `_preview` objects. Generate/review a product-local preview variant separately if using the existing preview Worker. Do not silently point preview at production accounts or reuse another product's proof.
7. After hosted two-account acceptance and owner/integrator approval, add `PRIVATE_CLOUD_ENABLED = "true"` under the reviewed `[env.production.vars]` in `wrangler.toml`, then use the existing protected PR/merge/publisher. No second hosting platform or domain change. Verify exact live source and `/api/private-cloud` behaviour; preserve all account/privacy release gates.

## Real two-account acceptance matrix

Use only the two owner-controlled test identities coordinated by root. The code/source has no test-mail seed or hidden bypass. Root coordinates registration and private code/password entry; never log OTPs, cookies, tokens, private project contents or proof values. Run one bounded journey, not bulk mail/load traffic.

| Check | Expected actual result |
|---|---|
| Registration → registration OTP → created → sign-in → fresh OTP | Provider-managed delivery/verification; no session before sign-in OTP; no repeated mail on reload |
| Fresh sign-in and restore | Valid HttpOnly cookie, complete size below4096bytes; restore sends no mail; old incompatible cloud cookie requires fresh sign-in |
| A creates native Docs/Sheets/Slides/PDF copies | Durable acknowledgement only after backend commit; native payload matches model; open creates explicit new editable draft |
| B lists and guesses A's known projectID | A absent from list; direct read/update/delete returns not-found; no owner supplied by browser can redirect operation |
| A updates with current/stale revision | Increment succeeds; stale update/delete conflicts rather than losing data |
| A/B profile and avatar | Separate private profile, type/size checks; prior-user image/state disappears at switch/signout |
| Account switch during delayed fetch/save | Old result cannot display or change the new account; requests cancelled/invalidation and native privacy epochs enforced |
| Expired/revoked product session, guest, no cookie, wrong origin | Denied; private device drafts/downloads preserved; no automatic guest import |
| Cloud offline/unconfigured/failure/limit | Clear error, no false Saved; device save/download remain available; exact provider Retry-After only when supplied |
| Delete and sign-out | Delete affects that exact owned cloud revision only; downloaded/device files are not implicitly deleted; verify unsaved-work policy |

Actual hosted provider and two-account HTTP checks remain pending despite the recorded schema installation. Passing browser fixtures plus disposable SQL is not the same as the whole hosted matrix. Current UI intentionally creates new cloud copies; it does not offer a misleading overwrite control. Closed-popup challenge continuity, provider-backed resend, full detailed-copy translation and unsaved-work choice review remain follow-up gates for full proposal completion.

## Rollback without data loss

First disable the product's `PRIVATE_CLOUD_ENABLED` variable through a reviewed release (or use the provider's existing last-known-good deployment rollback in an incident). The API then fails closed while encrypted device copies and existing account flows remain intact. Do not delete cloud rows, profiles, Auth identities, proof rows or original account migrations. Existing downloaded files are unaffected.

If a database-side emergency stop is required, the authorised migration owner may revoke only the new RPC execution grant from `anon` in a separately reviewed transaction; preserve the function/tables/data for investigation and recovery. Do not revoke the existing account RPCs. Re-enable only after regression/ownership checks and an explicit recorded decision. A schema rollback does not require DROP TABLE; destructive cleanup is not authorised.

## Receipts to record

Reviewed source commit/tree; assigned one migration version and checksum; preflight pass/collision outcome; exact namespace; deployment revision; flag state; actual acceptance matrix results; pending checks; rollback decision. Record no secret values or personal document labels. PR532 remains held for external integration/required CI and backend activation; it is not the completed24-product rollout.

## Private response/cache review

No service-worker registration, workbox handler or CacheStorage API was found in the current repository source. The cloud/profile transport is POST-only, same-origin credentials, `cache:no-store`, `redirect:error`; all Worker responses carry `Cache-Control:no-store`. Both Worker environment asset intercept lists include `/api/private-cloud`, so the route is handled by the Worker rather than a static asset cache. Profile/avatar data is in-memory only; avatar preview uses a bounded data URI, never an externally loaded profile URL. New account-scoped lists/requests are discarded on privacy-epoch changes/unmount and are not written to generic localStorage or an offline cache. Existing encrypted private device storage remains separately owner-scoped.

This source audit does not establish that an old browser profile has no previously installed service worker. Final hosted acceptance must inspect the real browser/service-worker state and actual private API response headers. Do not remove unrelated caches or user files; invalidate only a confirmed product-owned stale runtime/cache if discovered through the normal product upgrade path.
