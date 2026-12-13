# Sheets Format Cells — Font and solid Fill Apply

This bounded profile connects the existing Format Cells dialog's Font and Fill tabs to the worksheet's real formatting/history transaction. Supported edits are the existing validated family list, 1–200 pt sizes in half-point steps, bold/italic/underline, six-digit RGB font color, solid RGB fill and No Fill. Number, Alignment, Border and Protection remain visible but disabled within this committing dialog. Strikethrough and fill patterns remain unavailable. Existing ribbon commands outside this dialog keep their behavior. Full WPS parity is not claimed.

The snapshot covers the entire selected A1–Z100 rectangle. Mixed values are explicit; absent direct metadata shows Default instead of inventing Calibri/11 pt or writing inherited styles. An optional `effectiveFormats` map supplies read-only inherited display seeds (for example the native sample's bold A–E cells on rows 1 and 8). Only changed fields enter the patch; inherited seeds are never published. No Fill removes a direct fill override rather than storing white. Invalid or unsupported patches reject atomically; a no-op does not call the transaction or clear redo.

`SheetFormatSettingsBinding` is an optional prop named `formatSettings` on `SheetsRibbonConnected`. It exports from `src/sheets-format-settings.ts`:

```ts
type SheetFormatSettingsBinding = {
  capture(): {
    identity: unknown;
    range: SheetRange;
    formats: SheetFormats;
    effectiveFormats?: SheetFormats;
  } | undefined;
  apply(identity: unknown, patch: SheetSettingsPatch): boolean;
};
```

Root integration must read **latest refs**, rather than render-captured document/range/account values, in both callbacks. `capture` returns undefined unless the active document is Sheets, the account lease is currently valid (check the immediate performance deadline and guest remaining-zero state), and clipboard/busy/closing/task/modal/filter-hidden guards permit formatting. The opaque identity must change on document/source revision, active worksheet, selection changes including away-and-back, values/formats changes and access changes. Include the existing monotonic worksheet clipboard epoch and root access epoch; also keep source/worksheet/data references in the root guard. The module additionally compares the exact rectangle and canonical raw format fingerprint at Apply time.

`apply` must immediately recapture and compare identity before invoking the existing `applySheetFormatPatch`; retain its filter-hidden/clipboard-pending guards and metadata cloning. Return true only for an actual successful history replacement (for example return Boolean(next) from that function); a swallowed error or no-op must return false. Use the existing `publishSheetWorkbook` path so current workbook caches, explicit types, retained format codes and original XLSX source survive font/fill edits. Preserve one atomic formatting history entry and actual dirty comparison. Do not route this through clipboard operations, which deliberately refuse typed-workbook bulk value changes.

The dialog cancels on parent blocking or leaving Studio, and a stale snapshot cannot revive. Native modal keys, tab categories, Cancel/escape focus and unsupported-field visibility remain part of the historical browser audit. A parent last-instant refusal is not presented as success.

## Validation and delivery status

Module tests: eight passed, covering actual `SheetHistory`, mixed/default/effective seeds, atomic font/fill rectangle changes, raw value preservation, undo/redo, No Fill, no-op redo retention, invalid/unsupported/accessor refusal, stale range/revision/access, parent refusal, and the independent typed-workbook fixture with cache/type/format-code preservation and exact whole-workbook undo. `tsc -b ui-rebuild` passed. No full build, full-app browser or live publication has been performed by this module agent.

`tests/browser-sheets-format-settings.mjs` is a candidate full-app regression for the root binding: actual native/XLSX downloads/reopen, invalid size, Font/Fill Apply, atomic undo/redo, Cancel, No Fill, worksheet-stale programmatic Apply, retained original bytes/caches/types/codes. `SHEETS_SETTINGS_ACCOUNT_REQUIRED=1` uses the local native account fixture to check guest expiry; it never sends live verification emails. The existing Format Cells browser audit now expects disabled unsupported controls and cancels real Font/Fill drafts without mutating the saved typed workbook. Root must run both browser scripts against its real binding, add required workflow execution/independent file-reader coverage, and perform normal checked publication plus exact live verification before recording delivery.
