# Sheets Clear Formats and Clear All

Clear Formats removes direct per-cell overrides in the selected rectangle and retains raw values/formulas. Inherited worksheet/table styling becomes visible again. Clear All clears contents and direct formats in one mixed SheetHistory transaction. Clear Contents retains its existing values-only behavior. No Fill continues to remove only fill overrides.

All actions use the current range capture and hidden-row guard. They reject invalid or oversized history payloads atomically and preserve redo on no-ops. One undo restores both dimensions of Clear All. Native JSON preserves the resulting cells and direct formats; CSV remains raw cell contents only, with no format claims.

Validation: sheets-clear.test.ts, sheets-history.test.ts and browser-sheets-clear.mjs. Browser script reuses SHEETS_URL when supplied; otherwise it starts and cleans up its own preview on port 4173. It runs in the standard browser suite and writes evidence under ui-rebuild/work/browser/sheets-clear/. Root performs CI/publication/live verification separately. This branch is not a full WPS/XLSX parity claim.

The complete per-placement working/partial/unavailable inventory is SHEETS_COMMAND_STATUS.json, regenerated with node --experimental-strip-types scripts/sheets-command-matrix.mjs. Live evidence remains null until the publishing agent records actual release verification. Direct-format Fill/Sort/clipboard movement remains follow-up work for this focused batch.

Local evidence in this focused batch: `npm run build` passed; 15 Clear/history tests passed; the actual Chromium Clear test passed five scenarios including filtered-hidden-range refusal; the existing formatting browser test passed nine scenarios including AutoSave and native reload. The complete `npm test` run is recorded separately in the publishing handoff when it finishes. Generated screenshot/download reports under ui-rebuild/work are local evidence artifacts, not shipped source files.
