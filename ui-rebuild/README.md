# AdigunFreeDocEditor — fresh UI/UX rebuild

Owner-approved fresh rebuild in `ui-rebuild/`. No existing application code was reused or changed. The owner approved the initial visual direction and now authorises small tested merges, deployment and live verification. Root AGENTS.md is binding.

## Run

From this directory: `npm install`, `npm run dev`, then use the local Vite address. Production check: `npm run build`. Model checks: `npm test`. DOM interaction check: `node tests/workspace.test.mjs`. Build before running the interaction checks.

## This review build

Fresh React, TypeScript, Vite, Tailwind and Lucide UI: Home file browser, dual navigation, search/type/location/star filters, list/grid views, module hubs, new-document modal, shared multi-document tabs, module ribbons, menus, Docs, Sheets, Slides, PDF and AI Slides layouts.

Working local interactions: open/focus/close tabs, edit rich text, structured Docs formatting/history, tables, links and inline images, browser-local save and native JSON download/reopen, text/CSV opening, 26-column/100-row sheet editing with SUM/AVERAGE/COUNT/MIN/MAX, cycle/reference errors, slide title/subtitle/notes editing, new/deleted/reordered slides, local outline-to-deck creation, PDF sample highlight/rotation/comment views. Sample data is illustrative and is not fetched from the owner's computer or connected drives.

## Explicit prototype boundaries

This is the requested first UI/UX mockup, not the finished office suite. Full fidelity to the reference has not been browser-screenshot verified in this environment. Advanced ribbon buttons open a clearly labelled preview panel instead of pretending their engine works. There is no live AI provider, cloud account/sync or complete Office-file engine, real PDF renderer, PDF conversion/encryption/redaction, production shape transforms or complete undo/history across all modules. PDF pages are a sample visual layout, not a loaded PDF. Native preview saves use `.adigun.json`; do not relabel JSON as DOCX/XLSX/PPTX/PDF. Original sample names/extensions in Recent describe reference fixtures, not a claim of binary-format compatibility.

The original app's existing capabilities are deliberately not imported into this fresh UI. Remaining integrations require implementation and per-format round-trip validation under the active goal.

## Verification

TypeScript and Vite production build pass. Seven model tests cover independent documents, genuinely blank Docs and aggregate formulas. 130 structured-editor tests cover selected formatting, history, session isolation, tables, links, sanitisation, headings, lists, alignment, indentation, images, empty documents and native HTML round trips. A DOM-level interaction check opens all five modules in the same shared tab strip, verifies the budget total (12,350, calculated from the actual rows), checks ribbon changes and non-destructive tab closure, and reports no runtime errors. Pixel/layout screenshots remain unverified: the shared browser control tool is unavailable in this chat. No preview server was started for the initial review. Subsequent deployment evidence is recorded in the root rebuild goal.

Owner's two uploaded specifications are copied under `reference/`. `ACCEPTANCE.md` records binding branding, opening behaviour and incremental delivery requirements.

## Structured Docs core increment

Docs now uses a pinned TipTap/ProseMirror engine rather than global execCommand. Its existing ribbon controls act on structured selections; per-document sessions retain selection/history when switching tabs. The table picker creates actual 1–8 by 1–10 editable tables; links reject executable URL schemes; inline image uploads preserve their data and alternative text in supported native saves. Blank Docs are genuinely empty. Local-storage failures keep edits open and report failure instead of claiming a save.

This closes a functional editing slice, not all Docs requirements. Complete DOCX/DOC fidelity, page geometry/pagination, advanced review/references, full style/dropdown parity, floating text boxes and browser visual verification remain open. The editor dependency raises the main bundle above Vite's 500 kB warning threshold; code splitting remains a performance follow-up, and the warning is not suppressed.

## Native formatting compatibility

Legacy FONT tags from the first native preview are migrated to supported structured typography. Font controls show mixed or custom font families/point sizes rather than substituting a default, and Grow/Shrink preserves differing text runs. Native HTML/JSON migration and a fresh-app reopen are tested. This is not a binary DOC/DOCX importer or a guarantee of arbitrary HTML/CSS fidelity; browser visual comparison and the full style gallery remain open. See ../docs/rebuild/DOCS_NATIVE_FORMATTING.md.

## Real DOCX export subset

Docs Menu → Export DOCX produces actual OOXML for the supported text/list/table subset, with explicit refusal of unsupported content. DOCX_EXPORT.md and format-support.json in the root rebuild docs record limits. Native JSON saves remain available. Editable DOCX subset opening is available; full compatibility and Word/WPS rendering verification remain open. An independent pinned Python package-reader check runs in CI before deployment.

## Import package foundation

A bounded, CRC-checked Office ZIP transport now has 12 independent-fixture/corruption/resource-bound tests. It now feeds the editable DOCX subset importer. The root DOCX_IMPORT.md records conversion limits, compatibility notes and shared-opening verification.

## Unsaved work and tab closure

Document-specific dirty markers and a Save/Discard/Cancel close dialog now guard implemented model edits and new/imported copies. Browser-save failures preserve edits; fallback download requests keep unsaved indicators. See ../docs/rebuild/WORKSPACE_SAVING.md for snapshot, session cleanup and verification limits.

## Docs page setup

Margins, Orientation and Size now update project/canvas/ruler settings and supported single-section DOCX geometry. Native saves and discard restore those settings. See ../docs/rebuild/DOCS_PAGE_LAYOUT.md for exact dimensions, supported import/export and unimplemented pagination, advanced section and rendering checks.

Page setup now participates in the same per-document undo/redo history as typing. Native saves keep current geometry; history is session-local. See DOCS_HISTORY.md for boundaries, background sessions and verification limits.

## Editable Unicode symbols

Docs Insert → Symbol now inserts actual editable Unicode text with native/DOCX persistence and undo/redo. See ../docs/rebuild/DOCS_SYMBOLS.md for supported codes, tests and font/catalogue/rendering limits.

## Live word statistics

Docs Review → Word Count and the status-bar total now show live document/selection statistics. See ../docs/rebuild/DOCS_WORD_COUNT.md for Unicode rules, scope, tests and unverified WPS/page-count parity.

## Sheets CSV contents

CSV opening now supports quoted UTF-8 fields, embedded newlines and explicit current-grid bounds. Menu → Export CSV writes actual cell contents; native saves remain separate. Multiline data can be edited in the formula bar. See ../docs/rebuild/SHEETS_CSV.md for limits, exact value/byte semantics, independent reader tests and unimplemented workbook/dialect features.

## Sheets cell undo/redo

Actual grid/formula-bar edits now share per-sheet bounded history through toolbar and keyboard controls. See ../docs/rebuild/SHEETS_HISTORY.md for grouping, session/save/discard semantics, tests and remaining workbook/visual gaps.

## Sheet ranges and numeric totals

Mouse/Shift/keyboard and Name Box address selection now drive per-document ranges and live numeric Average/Count/Sum. See ../docs/rebuild/SHEETS_SELECTION.md for counting rules, edit/history integration and unverified/full-workbook behaviour.
