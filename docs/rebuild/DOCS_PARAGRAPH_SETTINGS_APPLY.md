# Docs Paragraph settings Apply

Bounded connected operation: Home → Paragraph settings applies Left, Centered, Right or Justified alignment and Single, 1.5 lines, Double or Multiple line spacing (0.5–10) to the complete selected paragraphs/headings. A caret affects its current paragraph. Paragraphs in lists and tables retain their structure. These bounds describe this implementation; exact complete WPS dialog fidelity is not claimed.

The dialog seeds its supported settings from the actual paragraphs. Mixed values remain explicit; inherited line spacing says Style default and unsupported existing values retain a Current value hint. No synthetic Single default replaces an existing custom line height. Unsupported options remain visible, but changing them blocks Apply until restored. In particular, Before/After are labelled in lines in the reference draft: this increment does not reinterpret those as the point values used by the separate working spacing dropdown. Distributed alignment, At least/Exactly spacing, indentation, direction, pagination, Asian text options and Tabs remain outside this Apply profile.

Only changed supported fields are applied. Alignment-only edits preserve paragraph and inline line heights. A changed line-spacing setting clears conflicting inline line-height attributes across each complete target paragraph while preserving its other marks, paragraph spacing, indentation, heading level, list/table structure and unrelated content. Apply is a single isolated undo action. A genuine no-op returns without dispatching and preserves redo. Validation, stale snapshot or a plugin-refused document transaction rejects without closing as successful or changing content/undo/redo. Refused dispatch receives its own error rather than the no-op message.

Snapshot guards reject read-only/destroyed/foreign editors, non-text selections, unsupported selected text blocks, document or selection revisions (including away-and-back). The existing root-owned `fontSettingsAccessKey`, `fontSettingsBlocked` and immediate `fontSettingsAllowed` props now guard both Font and Paragraph settings. No main/account/credential/protocol changes are required. Access-key changes discard and close the old draft; reauthentication cannot revive it. Cancellation and draft inspection never dispatch content changes.

## Verification

From the repository root:

- `node --experimental-strip-types --test ui-rebuild/tests/docs-paragraph-settings.test.mjs`: nine engine/draft-boundary tests, including refused `filterTransaction` and unchanged redo.
- `VITE_PRODUCT_TRIALS=true npm run build --prefix ui-rebuild`.
- `DOCS_PARAGRAPH_ACCOUNT_REQUIRED=1 node --experimental-strip-types ui-rebuild/tests/browser-docs-paragraph-settings.mjs`: actual compiled UI, real native-account Worker fixture, mixed seeds, invalid/unsupported drafts, Apply, undo/redo, stale selection, native/DOCX downloads and reopen with fresh editor identity, guest lease expiry then password/OTP reauthentication and a fresh authorized draft. No real emails or production account fixtures.
- `/tmp/adigun-pptx-reader/bin/python ui-rebuild/tests/docs-paragraph-settings-independent.py` locally, or the repository's python-docx validation environment in CI: independently reads both model and actual browser DOCX outputs, checks paragraph alignment, multiple line spacing, retained point spacing, marks/family and unchanged content.
- Existing `browser-docs-text-settings.mjs`: all existing field/tab/draft/cancel/keyboard inspections at 2027/1440/1024. Unsupported draft changes remain unprocessed. Its report description now distinguishes inspection from the separately tested bounded Apply operations.

Local results: the initial production-trials build, full account browser and independent readers passed, as did the historical multiwidth inspection and 172 relevant Docs engine/font/paragraph tests before the final defensive dispatch check. Final nine Paragraph units and typecheck cover the defensive refused-transaction check. Root will rebuild and rerun the final integrated source before release. No publication was performed by the module agent.

Root integration adds the new `.mjs` unit/browser commands to package scripts, the required-account browser command to the production trial workflow, and the independent reader after the browser/model artifacts exist. Both new tests locate artifacts relative to their source files and do not assume invocation from the repository root. `DOCS_PARAGRAPH_URL` optionally selects an actual website for a separate real-origin browser run; the account-fixture branch is explicitly refused when that URL is supplied.

Normal PR checks, current-head security checks, production publication and exact live source/asset/behavior verification are remaining release gates. The broader editor goal and other settings remain incomplete.
