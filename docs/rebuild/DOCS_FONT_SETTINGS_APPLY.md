# Docs Font settings Apply

Bounded operation: nonempty text selection; changed Latin font family, point size (1–200 in half-point increments), and six-digit font color. A single isolated history transaction preserves unrelated marks and attributes. Mixed font/size fields remain blank with a Mixed hint; mixed colors are explicitly labelled. Draft cancellation and engine no-op do not mutate history. Any changed unsupported setting blocks Apply until restored. Collapsed, read-only, destroyed, foreign editor, revised document or revised selection snapshots reject atomically. An access-key change discards and closes the old Font draft, preserving account-gate access above the panel. Root integration supplies access key and an immediate allowed getter for account lease, document and busy guards.

This does not implement other Font dialog fields, script-specific fonts, character spacing, font effects, defaults or Paragraph Apply. It does not claim complete reference parity. Existing controls and menus remain visible.

Required checks (run from ui-rebuild, dependency symlink retained):

- `VITE_PRODUCT_TRIALS=true npm run build`
- `node --experimental-strip-types --test tests/docs-font-settings.test.mjs`
- `DOCS_FONT_ACCOUNT_REQUIRED=1 node tests/browser-docs-font-settings.mjs` (with root account binding)
- `python3 tests/docs-font-settings-independent.py` (python-docx independent reader, after engine and browser artifacts)
- Existing `node tests/browser-docs-text-settings.mjs` and Docs interface/layout/shortcut/fullscreen regression commands during integration.

Add the new Node commands to the shared package scripts during root integration; feature branch does not modify shared scripts. The browser test uses the real native account Worker fixture and actual download/open flows. The optional required-account browser path expires the actual Worker lease, attempts Apply despite DOM inert, then registers and signs in through password plus OTP to prove an old draft cannot revive. This path requires root account binding. No publication is performed by this branch.

Root integration adds a monotonic access key covering document/model identity, account status/deadline and global blocked transitions, including guest expiry where status and deadline remain unchanged. The immediate allowed getter checks the performance-clock deadline before a timer/render tick. It does not rely on DOM inert as the mutation guard.

Root also repairs shared account access over pending panels: account/gate layers sit above feature overlays, pending body portals become inert while locked, and fullscreen exits on lock so the account prompt remains visible. `browser-settings-account-access.mjs` verifies real pointer/input access and unchanged editor content for an expired Paragraph panel both in and outside fullscreen. This does not change account credentials, the service protocol, trial duration or access policy.

Local integrated production build, Font/native/DOCX/expiry→OTP browser tests, independent reader, existing text-settings inspection and shared native-key modal regression passed. Normal PR/current-head security checks, production publication and live source/asset/behavior verification are still release gates.

Ribbon draft/menu portals also dismiss when navigation leaves Studio; returning to the landing page does not expose a stranded editor overlay or change document content. The account regression covers this after expiry. Roundtrip browser assertions wait for the actual newly imported editor identity and valid Apply state rather than matching text still visible in the previous document.
