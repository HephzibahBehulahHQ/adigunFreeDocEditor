# Account rollout · in progress, not live

Baseline: ccae7ca2bcb3a39eaf9d4cbf68f65bacfe8512bd. The account proposal in hallo is read-only design reference, never a production dependency.

The existing Worker already implements registration credentials→OTP→registered and separate sign-in credentials→OTP→session. Verified sessions have private encrypted browser storage; that is not account cloud project saving. This branch adds a gated private cloud/profile API and a reviewed migration proposal. `PRIVATE_CLOUD_ENABLED` defaults absent/disabled; it must stay disabled until migration and real two-account staging validation pass.

Cloud/project ownership comes only from the encrypted HttpOnly product cookie's provider subject/session, not request-supplied owner or email. The database independently checks the Worker proof and active verified product session. Password-reset revocation invalidates that DB session. Existing cookies lacking provider subject/session may still open device records but must sign in freshly for cloud. Native project payloads use the existing `adigun-native-preview` version1 document format, not a new Office-conversion claim. Optimistic revisions prevent lost updates; limits are 2MiB per request and 500 projects per account. Avatar inputs allow PNG/JPEG/WebP data only, bounded to 140000 encoded characters; no SVG/HTML. Content remains private JSON, not public object URLs.

## Deployment prerequisites / root review

1. Review and test `supabase/migrations/DRAFT_20261220_private_cloud.sql` on an isolated database with existing account schema. Do not run on the shared project automatically. Preview namespace needs an independently reviewed equivalent; production migration does not add it.
2. Verify two owner-controlled accounts' create/list/read/update/delete/avatar paths, direct-ID denial, session expiry/recovery revocation, conflict handling and native save/reopen.
3. Set `PRIVATE_CLOUD_ENABLED=true` only on the intended product Worker after those checks. Existing `SUPABASE_URL`, publishable key, account secret/proof and limiter bindings remain required. No values belong in this document or public assets.
4. Run all canonical release gates, then normal publisher and exact-live checks. A draft PR, synthetic test or migration source is not proof of deployed isolation.

This agent has not sent real mail, applied shared migrations, changed provider settings or deployed production. Root subsequently installed the reviewed schema centrally; see the installation receipt below.

## Implemented and verified on this branch

- Compact sign-in/create tabs and separate recovery/code steps; password visibility toggle; no duplicate action select. Existing password+email-code protocol unchanged.
- Four interface language translations for account controls; existing theme with dark account surface. Native modal focus return/Escape and background inertness. Corrected an observed production trial observer conflict that otherwise cleared account-modal inertness.
- Optional profile editor and actual native cloud document list/create/read/delete UI. Cloud creates a new named copy, opens as a new independent draft; never silently overwrites device files. Update endpoint supports revision conflicts; UI does not claim an overwrite action it does not expose.
- Worker forwards valid provider Retry-After; frontend no longer invents a one-minute wait. No change to anti-abuse limits, SMTP, provider settings or accounts.

Verification: root Node suite26passed; targeted account/cloud13passed (including allfouractual native FileDoc transport roundtrips and complete cookie<4096bytes); actual disposable PostgreSQL16 grants/ownership proof/session tests; final TypeScript+production build passed. Existing compiled account DOM lifecycle passed on the development artifact. Final production Chromium compactaccount12language/viewportcases and existing nativeaccount lifecycle320/1440 passed, including allfourOfficeformat downloads, immutableguestlease, registration/sign-in, delayedsessionexpiry and preservedexplicitGuestcopy. Provider OTP/mail in these tests is deliberately synthetic/loopback; no real delivery has been verified for this rollout. Browser assertions/SQL source live in this repository; screenshots/reports are local generatedwork, not privateproductiondocuments.

## Remaining gates / merge queue

Root centrally installed schema version20261220090141 using exact reviewed SQLcd2f479b64cfba24238970a6df71c01893aa082aaa6542d0db0ada996dce244f. Do not replay it. PRIVATE_CLOUD_ENABLED remains absent/off. Actual hosted cloud/profile, two-real-user authorization, real-mail registration/sign-in/recovery, deployment and full canonical13gate acceptance remain pending. Pending verification resumes after close/reopen/reload only from a live sealed server challenge summary (mode/deadline only). Opening/closing/status reads do not request new mail; Start Again explicitly clears the pending cookie before new credentials. No email, password or code is saved in browser storage. A provider-backed resend action is not implemented. Some detailed server/status copy remains English; native-speaker review and full profile/cloud-language coverage remain pending. This branch is a reviewable increment, not a completedall-productrollout.

At preflight, main was ccae7ca2bcb3a39eaf9d4cbf68f65bacfe8512bd. Existing non-account feature PRs523–526 touch main.tsx and several updated nativebrowsertests. These branches were last updated on 13 December. They must not be merged or edited as part of this account change. Root directed release against the latest clean main rather than an indefinite hold for old open branches. A read-only merge preview conflicts in package.json for PR523 and in package.json/main.tsx for PR524–526; preserve their work and recheck any fresh overlap/publisher activity before account merge. No forcepush or secret changes. Latest observed main Worker deployment50522817609 and validation50522817539 succeeded; separate homepage notification50525259011 failed and was not changed here. No queued/inprogress deployment was observed in the inspected latest10runs.

## Central schema receipt / remaining activation boundary

Root applied `adigunfreedoceditor_private_cloud_profiles` version20261220090141 to `fqcbfnktdvqojyezxeis` after the scoped read-only preflight passed. Both tables' RLS and denied direct anon/authenticated SELECT were verified; the new proof/session-gated RPC permits anon execution only, and actual wrong-proof database invocation returned unauthorized. The original account migration20261123234945 and existing data/Auth/provider settings were preserved. Exact source checksum and full handoff: [PRIVATE-CLOUD-INSTALLATION.md](PRIVATE-CLOUD-INSTALLATION.md).

These provider receipts do not certify real two-account HTTP project privacy, real OTP/recovery delivery or live account UI. No runtime flag activation, merge or deployment has occurred. The immutable draft source is retained for checksum/reference; installation must not be replayed against existing objects.

### 20 December: account and saving standard adoption

Reviewed HB Brand Rules `global-accounts-and-trials/account-and-saving-standard.md`, version 1 (20 December), canonical main `41f8dcc`. This is a review reference, not a runtime or build dependency.

The current bounded candidate makes manual Save an explicit named destination choice, using the existing native format chooser. “Save in this browser” means the private browser workspace. “Save on this device…” launches the native computer file chooser directly from the format-button gesture when supported; otherwise the same file action is “Download a file”, with browser download settings explained. Picker cancellation does not trigger a download or browser/cloud save. Native file success is acknowledged only after write/close completes. Save As allocates a separate native project identity and retains the original editor. Normal Office serializers and the editable `adigun-native-preview` format remain in use. Empty/default Untitled names are rejected and errors/cancellation leave the document open. Browser recovery/autosave remains separate and labelled.

Page lifecycle and cross-tab account invalidation redact the workspace immediately and restore it only after provider/session revalidation. Unknown legacy plaintext drafts remain quarantined, with no preview/import/adoption UI; verified owners reopen only their own encrypted namespace. Downloaded OS files are outside app-account isolation and are never automatically imported.

Acceptance remains layered: synthetic loopback Worker/browser checks and actual disposable PostgreSQL role/session ownership tests do not certify real hosted two-account/email privacy. Cloud runtime stays OFF despite the installed schema. The original 13 release gates remain pending. Before any release, recheck latest main, current publisher activity and any new runtime overlap. Old feature PRs are preserved separately; root has removed an indefinite hold based solely on those old branches.

### Interrupted verification and native computer-file checks

The production 390px browser check verifies server-confirmed pending registration/sign-in after close/reopen/reload without a second begin request or persistent email/password/code, in-flight verification cancellation with restored focus, explicit server cancellation, and a separate fresh sign-in. Native save checks exercise the real format-button gesture against a synthetic OS-picker handle, actual native bytes/write/close, cancellation with no download/browser/cloud fallback, and unchanged owner isolation. These are synthetic browser/provider/picker fixtures, not a real mailbox or OS-file integration certification. Existing 320/1440 production native lifecycle tests still pass with all four Office download formats and delayed expired-session refusal. Original full CI and all canonical pending gates remain required.
