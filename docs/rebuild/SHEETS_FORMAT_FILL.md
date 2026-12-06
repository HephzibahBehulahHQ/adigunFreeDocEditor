# Direct-format-aware Fill

Directional Down/Up/Right/Left and physical drag Fill now copy the source's native direct cell formats with values and supported relative aggregate formulas. A missing source format removes the target override; this preserves inherited worksheet/table styling. Repeating patterns always read the original source, including backwards fills, without cascading overwritten values or styles. A style-only difference is a real change even when values already match.

Each Fill publishes one combined SheetHistory transaction. Undo restores values and formats together; no-op Fill preserves redo. Existing A1–Z100, payload, aggregate-reference and hidden-row restrictions apply before publication. Captured snapshots include format identity so async/drag results cannot apply after a format-only source change. Native JSON and AutoSave preserve direct formats; CSV remains raw cell contents only.

Local validation: sheets-fill-format.test.ts covers four directions, direct-format removal, repeating formulas/styles, one mixed undo, no-ops and atomic unsupported-formula refusal. browser-sheets-fill-format.mjs uses the existing SHEETS_URL preview (default4175), physical pointer gestures, real menu actions, native/CSV and AutoSave. It does not start another server. Root owns publication/live evidence.

Limits: inherited CSS/table styles are not materialized into copied metadata; formatting support remains the native bounded profile. Relative formula copying remains limited to the five supported aggregate range functions. Sort/clipboard format movement and XLSX support remain follow-up work. This is not a full WPS compatibility claim.

Validation completed locally: build passed; 23 Fill/history/Clear unit tests passed; the existing compiled Fill, Clipboard, Filter and Sort regression workflows passed. Actual Chromium passed five scenarios: directional formula+style copy, physical pointer two-row pattern with mixed undo/redo, atomic unsupported-reference refusal, native/CSV round-trip and AutoSave with preserved history. No force clicks or synthetic pointer event substitution were used. Publication and live evidence remain pending root coordination.
