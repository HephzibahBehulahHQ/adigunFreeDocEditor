# Docs Page Break / Line Break submenu actions

Bounded connection of four existing, source-specified menu leaves only:

- `docs.insert.breaks.page-break`
- `docs.insert.breaks.line-break`
- `docs.page-layout.breaks.page-break`
- `docs.page-layout.breaks.line-break`

These use the existing Page Break block node and Hard Break inline node; no column, section, footer, pagination or new file-format engine is added. Other Breaks entries remain outside this processing profile.

## Real command and guard behavior

The module builds the same locked Tiptap insertContent/setHardBreak transaction used by the existing toolbar/keyboard foundations, without dispatching during availability checks. Caret/text-range and whole-document Select All behavior is preserved. Node selections, read-only/destroyed editors, unknown kinds and unsupported inline Hard Break contexts refuse. In a code block, Line Break refuses rather than reporting exitCode's different operation as insertion.

Execution checks the latest active editor/access key, account/busy getter and modal state before and after preparing the actual transaction. Retained menu items cannot mutate a previous context after a modal/account transition. An editor-state change during preparation cancels dispatch. Guards are independent of DOM inert and repeated at execution, not only when rendering a menu.

A successful operation requires the actual root transaction to have been accepted and the resulting document to match the prepared result. The existing trailing empty caret paragraph after a changed document ending in a list/table is accepted as the one known normalization. Plugin rejection cannot return success. Invalid/refused/no-op commands preserve content and existing redo. A genuine insertion is isolated from typing on both sides and takes one undo entry. Ordinary mark/paragraph structure and original source metadata remain owned by the existing editor/file pipeline.

This does not claim complete Word layout fidelity or arbitrary page-break import preservation. The existing DOCX exporter writes standalone `w:br w:type="page"` and inline `w:br`; the importer preserves the standalone export profile while retaining its existing warning/limits for page breaks mixed inside arbitrary imported Word paragraphs.

## Evidence and integration gates

Tested runtime including the separate native-data fix: `59597e6f72ed3e7ac6e73d080ec8b959fe2fa83f` (Break UI/helper commits `23ad298` and `8f80c6b`; surgical whitespace commit `59597e6`).

- Eleven `tests/docs-breaks.test.mjs` cases: exact four IDs, dry-run zero transactions/state/history changes, equality with existing commands at start/middle/end/range and Select All, mark preservation, typing-isolated undo/redo, list/table and trailing-caret behavior, readonly/destroyed/node-selection/code/unknown refusal, access rechecks and stale-state refusal, filtered transaction/redo, true same-content no-op/redo, native HTML and actual generated DOCX roundtrip.
- `tests/browser-docs-breaks.mjs`: compiled production account fixture; genuine DOCX input; actual click of each submenu; separate genuine native/DOCX downloads and fresh-editor reopens for all four; original byte retention; already-rendered readonly menu guard; real Save-to-laptop modal and stale closed-modal menu guards; guest expiry followed by password/OTP reauthentication and a fresh authorized insertion. No real signup emails.
- `tests/docs-breaks-independent.py`: independent python-docx/XML inspection of model and all four actual browser DOCX downloads, exact Page/Line Break counts, original text order and retained bold/family/size/color.

Commands for root integration, invoked with source-relative paths:

```
node --experimental-strip-types --test ui-rebuild/tests/docs-breaks.test.mjs
VITE_PRODUCT_TRIALS=true npm run build --prefix ui-rebuild
DOCS_BREAK_ACCOUNT_REQUIRED=1 node --experimental-strip-types ui-rebuild/tests/browser-docs-breaks.mjs
python3 ui-rebuild/tests/docs-breaks-independent.py
```

Browser supports a separate actual-origin `DOCS_BREAK_URL` run and rejects combining that external URL with the required-account fixture flag. Artifacts live in ignored `ui-rebuild/work/docs-breaks/`. The independent reader must run after model and browser outputs exist. Root must wire the new explicit unit/browser/required-account/reader commands into shared package and normal/production workflows; this module does not edit those shared files or publish.

Local verification passed: all 196 explicit Docs engine/Font/Style/Paragraph/Break cases, all 43 source Docs cases, typecheck and production-trial build. Mandatory Break account browser and independent model/all-four-download DOCX reader passed, including all eight exact native/DOCX reopens, original bytes, real modal/read-only/account guards, old menu dismissal and a fresh valid menu action with Undo. Existing mandatory Style, Font and Paragraph account browsers plus their independent readers also passed on the same compiled runtime. Normal current-head checks, integration build and exact live source/assets/behavior verification remain required. Existing live Font/Paragraph profiles and the broader incomplete goal are not replaced by these pending actions.

## Separate native whitespace data fix

The first actual Page Break native reopen exposed an existing data-loss bug: the insertion and saved HTML retained the suffix ` Beta`, but the default HTML parser reopened it as `Beta`. `59597e6` changes only Docs-owned editor creation to `parseOptions: {preserveWhitespace: true}` and adds focused existing engine tests. Exact content/space assertions were retained; no NBSP substitution or trimming was used.

Leading/trailing/multiple spaces and tabs now survive native and Word HTML parsing. With this locked schema's Hard Break linebreak-replacement support, literal HTML CR/LF inside a paragraph normalizes to genuine Hard Break nodes; explicit `<br>` remains a Hard Break. Markup-only indentation between blocks is ignored. Compatibility tradeoff: formatting newlines written *inside* arbitrary source HTML paragraphs now represent line breaks rather than collapsed spaces. Generated native HTML retains intended content, and DOCX uses `xml:space=preserve`, tab and break elements. This does not alter Slides or a shared schema.

Production Docs opening follows `DocsEditor` → `ensureDocsSession` → `createDocsEditor` for a new project identity. There is no production Docs native-open reset through `editor.commands.setContent`; the SDK's independent setContent parse-options default used by test/dev resets was not globally changed. HTML insertion through the Docs editor uses its configured parser options.

The separate whitespace commit has no Break IDs/helper or package/workflow edits, so root can propagate that data fix independently. The later browser-only correction requires the existing UI to dismiss the old menu after the real Save dialog closes; it also retains held-element/content/history checks and verifies a newly opened menu genuinely inserts and undoes a break.
