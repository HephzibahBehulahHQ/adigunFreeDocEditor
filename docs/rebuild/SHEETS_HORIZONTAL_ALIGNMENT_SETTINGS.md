# Sheets Format Cells — horizontal alignment

This bounded increment enables **Left (Indent), Center and Right (Indent)** in Format Cells → Alignment. Indentation stays zero. It reuses the existing native/typed `align: left | center | right` model, renderer, guarded settings binding, history and XLSX support. It does not implement General/reset, vertical alignment, indentation, wrapping, shrinking, merging, text direction, rotation or vertical text. All known source choices remain visible; unsupported controls and choices remain disabled. Full WPS parity is not claimed.

## Current states and guarded Apply

The entire selected rectangle supplies direct horizontal state. Uniform missing metadata displays General as a current automatic-mode indicator; disagreeing direct/absent values display Mixed. Neither becomes a writable reset choice. The snapshot reads alignment from direct formats, even when an optional effective-format seed is supplied, so inherited presentation cannot invent direct Left/Right overrides. Existing native automatic alignment is column-based and typed-workbook automatic alignment follows result type; those behaviors remain unchanged.

Only explicit Left/Center/Right changes enter the patch. `align: null`, empty/General/automatic values and unsupported alignment properties reject before the parent transaction, including programmatic attempts. Other unsupported fields stay disabled rather than being silently ignored. Untouched Font/Fill/Alignment properties are absent from the patch. Real changes can combine all three tabs in one atomic history entry. Existing direct no-op filtering preserves redo and does not mark the file dirty.

The same current document/source/worksheet, cells/formats, rectangle, selection/access epochs, clipboard/busy/filter-hidden and immediate account deadline guards protect capture and Apply. A stale or parent-refused change cannot report success. Source bytes, raw values, literal types, formulas, retained codes, current workbook caches and unrelated styles are not changed by alignment. The existing publisher/history handles dirty state and undo/redo. No main, shared OfficeRibbon, package, workflow or account protocol changes are needed in this module.

Routes remain `sheets.format-cells.alignment` and `sheets.context.format-cells`; existing direct toolbar IDs `sheets.align.left-align`, `sheets.align.center-align`, `sheets.align.right-align` retain their behavior. No menu-placement count is inflated by the added processing profile.

## Validation and handoff

Thirteen settings tests passed, including actual SheetHistory, all three directions, combined Font/Fill changes, direct automatic/mixed states, noninvented effective seeds, reversed rectangles, no-op redo preservation, invalid/General/null refusal, stale range/revision/account and last-moment parent refusal, plus typed-workbook caches/types/codes and exact whole-workbook Undo. `tsc -b ui-rebuild` passed. No full build, browser execution, deployment or independent browser-download reader execution has been performed by this module agent.

The historical `browser-sheets-format-dialog.mjs` retains six tabs, complete source choices, dialog geometry at 2027/1440/1024, native-key navigation, disabled unsupported operations and exact nonmutation/previous-history assertions. It now tests enabled Horizontal native arrow keys and cancels supported Horizontal/Font/Fill drafts.

New candidates for root integration:

- `browser-sheets-alignment-settings.mjs`: actual native automatic-mode/right alignment/Undo; typed Mixed, reversed rectangle Alignment+Font+Fill Apply/Undo/Redo, real Left and Center, preserved raw metadata/cache/source, no-op/Cancel, stale worksheet refusal, real native/XLSX downloads and fresh reopening. `SHEETS_ALIGNMENT_ACCOUNT_REQUIRED=1` uses the local native account fixture, requires a real guest lease, and tests expiry/stale Apply/OTP reauthentication/authorized Right change and Undo. It uses a genuine Save before the persistence snapshot because AutoSave is off by default. No live verification email is sent.
- `validate-sheets-alignment-settings.py`: openpyxl reads those actual browser exports. It checks selected horizontal alignment/zero indent, atomic family/fill changes, other font/alignment attributes, other cells' styles, typed values, formulas/codes/caches, original source and exact native workbook Undo/Redo. Paths resolve from the source file.

Root owns browser/build slot scheduling, required package/workflow execution, full regression, normal PR checks, serial publication and exact actual-live verification. These candidates were syntax-checked only; their existence is not execution evidence. AI/Tools remain paused; no paid service, billing change or check bypass is introduced.

## Disabled-option diagnostic and stronger assertions

The first compiled account-browser attempt failed a Playwright `option.isDisabled()` assertion for General. Settled DOM evidence showed every unsupported option had both the native disabled attribute and `HTMLOptionElement.disabled === true`; no runtime controller re-enabled them. A minimal diagnostic reproduced Playwright's enclosing-label retargeting: a disabled option inside `<label><select>…</select></label>` reports the enabled select's state, whereas the same disabled option in an unlabeled select or with an external `for` label reports disabled. The injected Playwright implementation uses `follow-label` for element-state checks. This was a test API reporting issue, not a product change.

The tests now assert each option's real native property **and** disabled attribute, with its name in failures, and use genuine Arrow/Home/End keyboard events to prove that only Left/Center/Right can be selected. Synthetic `selectOption` deliberately bypasses native option disabling; separate checks ensure every such unsupported input makes OK disabled and cannot change the actual downloaded workbook/source. No aria-only replacement or runtime/shared-controller patch was made. Original logs, exact DOM evidence, keyboard/programmatic evidence and unchanged actual native download are retained separately from later verification. Diagnostic scripts are removed after use.
