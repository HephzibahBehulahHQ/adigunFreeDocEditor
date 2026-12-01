# AdigunFreeDocEditor — fresh UI/UX rebuild

Owner-approved local-only rebuild on `codex/fresh-office-ui`. No existing application code was reused or changed. The owner approved the initial visual direction and now authorises small tested merges, deployment and live verification. Root AGENTS.md is binding.

## Run

From this directory: `npm install`, `npm run dev`, then use the local Vite address. Production check: `npm run build`. Model checks: `npm test`. DOM interaction check: `node tests/workspace.test.mjs`. Build before running the interaction checks.

## This review build

Fresh React, TypeScript, Vite, Tailwind and Lucide UI: Home file browser, dual navigation, search/type/location/star filters, list/grid views, module hubs, new-document modal, shared multi-document tabs, module ribbons, menus, Docs, Sheets, Slides, PDF and AI Slides layouts.

Working local interactions: open/focus/close tabs, edit rich text, basic text formatting, browser-local save and native JSON download/reopen, text/CSV opening, 26-column/100-row sheet editing with SUM/AVERAGE/COUNT/MIN/MAX, cycle/reference errors, slide title/subtitle/notes editing, new/deleted/reordered slides, local outline-to-deck creation, PDF sample highlight/rotation/comment views. Sample data is illustrative and is not fetched from the owner's computer or connected drives.

## Explicit prototype boundaries

This is the requested first UI/UX mockup, not the finished office suite. Full fidelity to the reference has not been browser-screenshot verified in this environment. Advanced ribbon buttons open a clearly labelled preview panel instead of pretending their engine works. There is no live AI provider, cloud account/sync, native Office-file engine, real PDF renderer, PDF conversion/encryption/redaction, production shape transforms or full undo/history across modules. PDF pages are a sample visual layout, not a loaded PDF. Native preview saves use `.adigun.json`; do not relabel JSON as DOCX/XLSX/PPTX/PDF. Original sample names/extensions in Recent describe reference fixtures, not a claim of binary-format compatibility.

The original app's existing capabilities are deliberately not imported into this fresh UI. Integration requires a later approved implementation phase and per-format round-trip validation.

## Verification

TypeScript and Vite production build pass. Six model tests cover independent documents and aggregate formulas. A DOM-level interaction check opens all five modules in the same shared tab strip, verifies the budget total (12,350, calculated from the actual rows), checks ribbon changes and non-destructive tab closure, and reports no runtime errors. Pixel/layout screenshots remain unverified: the shared browser control tool is unavailable in this chat. No preview server was started for the initial review. Subsequent deployment evidence is recorded in the root rebuild goal.

Owner's two uploaded specifications are copied under `reference/`. `ACCEPTANCE.md` records binding branding, opening behaviour and no-merge/no-deploy requirements.
