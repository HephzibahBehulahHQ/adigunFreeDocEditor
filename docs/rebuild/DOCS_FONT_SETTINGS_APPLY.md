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
