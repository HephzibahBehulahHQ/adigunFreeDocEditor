# Direct-format-aware Sort

The existing Sort Records dialog now moves native direct formatting with each original record, inside the selected columns only. Header rows, outside columns and the original source snapshots stay intact; absent styles remove the target overrides. Existing stable equal-key ordering, text/numeric comparison, blank-last behavior, formula-range refusal, hidden-row guards and payload bounds remain unchanged.

Sort publishes values and direct formats as one chronological history transaction. Saved-baseline dirty state, native JSON, CSV raw contents and AutoSave use the existing shared publication path. Modal snapshots now include frozen cells and formats; a stale style state is rejected before applying.

Tests: sheets-sort-format.test.ts and browser-sheets-sort-format.mjs, using an existing SHEETS_URL preview at4175. The browser test exercises real ascending/descending dialogs, stable duplicate-key record styling, atomic mixed undo/redo, no-op redo preservation, formula refusal, native/CSV and AutoSave. Root coordinates publication/live evidence.

Limits: this moves direct metadata only, not materialized inherited worksheet/table CSS. Sorting formula-bearing records, custom/multiple sort keys and XLSX import/export remain unsupported. Sort does not move columns outside the explicitly selected record rectangle. No full WPS compatibility claim.

Completed local checks: build and 19 Sort/history unit tests passed. Actual Chromium passed five scenarios for styled stable records, mixed undo/saved baseline, no-op redo preservation, formula refusal, native/CSV and AutoSave. Existing compiled Sort/Filter regression results are reported with the commit handoff. Public/live verification remains root-owned and is not inferred from these local checks.
