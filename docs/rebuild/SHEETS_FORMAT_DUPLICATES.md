# Direct-format-aware Remove Duplicates

Remove Duplicates now compacts each retained original record's values and native direct formats together, inside the selected columns. It keeps first occurrences, respects the existing selected key columns/header/case rules, preserves outside cells/header styles, retains empty records and removes trailing direct-format overrides with cleared trailing contents.

One mixed history transaction restores both values and direct formats. Modal snapshots include format identity and refuse stale sources. Existing formula-bearing-range, hidden-row, bounds and payload guards remain. Native JSON and AutoSave persist the compacted direct formats; CSV remains raw contents only.

Tests: sheets-duplicates-format.test.ts covers stable retained styles, empty-record styling, outside/header protection, atomic mixed undo, no-op redo and formula refusal. browser-sheets-duplicates-format.mjs uses an existing SHEETS_URL preview at4175 for genuine dialogs, mixed history, no-op/refusal, native/CSV and AutoSave. Root owns publication/live evidence.

Limits: inherited CSS/table styles are not materialized into direct metadata. This is bounded duplicate-row compaction, not deletion of whole worksheet rows. No XLSX compatibility or full WPS parity claim.

Completed local checks: build and 19 duplicate/history unit tests passed. Actual Chromium passed five scenarios for styled original-record compaction, trailing format removal, mixed undo/saved baseline, no-op redo preservation, formula refusal, native/CSV and AutoSave. Existing compiled duplicate/filter regression results are reported with the commit handoff. Live verification remains pending the root publisher.
