# Sheets format publication and formula caches

The bounded publisher compares normalized active-worksheet raw cells and explicit cell types. If both remain unchanged, formatting and retained number-code edits preserve the **current workbook's** formula caches on every worksheet. History metadata caches are deliberately not republished: an archived worksheet history may predate an edit on another worksheet.

Any raw value or explicit type change still invalidates every worksheet's imported cache. A later format transaction or format undo cannot resurrect those invalidated results. Original XLSX bytes, cell types, number codes, formatting history and the existing full workbook dirty comparison remain intact.

This fixes exact format/undo publication: when no value/type edits intervene, the normalized workbook returns exactly to its saved state, including unsupported formulas' imported cached values. Native and XLSX saves retain those values. Full cache restoration after **value undo** remains unfinished; it requires workbook-wide snapshots or cache provenance beyond per-sheet history.

## Validation

`node --experimental-strip-types --test src/sheets-publish-workbook.test.ts src/sheets-history.test.ts src/sheets-xlsx.test.ts`: 29 passed. New tests use the independent typed XLSX fixture, unsupported cached IF formulas on both sheets, exact full-workbook equality after format undo, native/XLSX reopening, value/type invalidation, stale active metadata and edits on another worksheet, plus number-code-only publication.

Shared integration is owned by the root agent. Import `publishSheetWorkbook` from `./sheets-publish-workbook` in main.tsx; replace the existing `workbook=normalizeSheetWorkbook({...current.workbook,...})` construction inside publishSheet with `workbook=publishSheetWorkbook(current.workbook,cells,normalized,metadata)`. Keep the missing-metadata guard and dirty comparison unchanged.

A real Chromium run against a temporary main.tsx helper binding through Vite dev passed: format/undo returned to clean status, downloaded native workbook and original source bytes matched exactly, cached unsupported display remained 1, and a subsequent value edit plus format/undo kept all caches empty. Actual XLSX downloads were independently read with openpyxl: both unsupported IF formula caches remained 1 after format undo and were absent after value invalidation; imported date/custom codes remained yyyy-mm-dd and 00000.00. Artifacts: /tmp/sheets-history-audit/browser-report.json, browser-before.json, browser-undo.json, browser-undo.xlsx, browser-invalidated.json, browser-invalidated.xlsx and openpyxl-browser-report.json. LibreOffice was unavailable. The temporary main binding was restored and is excluded from this feature commit. The first compiled build attempt used outdated borrowed dependencies and failed on missing browser-fs-access; no compiled-build success is claimed. Root owns the final build with the complete locked dependency tree.
