# Typed-workbook IF calculations

This increment adds a bounded conventional IF calculation profile to **typed workbooks** imported from XLSX or retained in an editable native project. It does not add IF to the separate legacy/native `calculate` function, change CSV/clipboard coercion, implement the Logical ribbon operation or establish full Excel/WPS formula parity.

## Supported behavior

- Exactly three IF arguments: `IF(condition, value_if_true, value_if_false)`.
- Conditions are numeric, boolean or blank scalar values. Zero and blank are false; nonzero numbers are true.
- Comparisons `=`, `<>`, `<`, `<=`, `>`, `>=` accept numeric scalar operands and blank-as-zero. They bind below existing arithmetic. Text comparisons, boolean comparisons, text conditions and chained comparisons remain unavailable rather than being guessed.
- Existing arithmetic, quoted text with doubled-quote escapes, TRUE/FALSE values/functions, selected direct/cross-sheet references, supported functions and nested IF can occur in branches.
- Both branches must parse structurally within the existing 8,192-character and 64-level syntax limits. Evaluation then reads only the selected branch. Unselected division errors, cycles, missing-sheet references, valid unsupported calls/names and overflowing numeric literals do not execute. Malformed syntax in an unselected branch still refuses the expression.
- Selected known error literals and dependency errors remain errors. Selected unsupported expressions remain `source: unavailable` with the raw formula and existing reason.
- Strings such as `"00123"`, `"2"` and `""` remain typed strings, with no `numericValue`; boolean results remain booleans. Existing reference provenance and aggregate coercion rules remain intact. A referenced formula returning text is ignored by numeric range aggregates; existing explicit arithmetic/direct-function argument coercions are unchanged. A selected blank reference retains the existing outer formula convention of numeric zero.

`typed-sheet-expression.ts` builds a bounded syntax tree; no JavaScript evaluation occurs. Flat arithmetic is represented as iterative chains to avoid a recursive left-spine stack overflow. Syntax and selected evaluation spend the shared 20,000-work budget. Dependency depth remains bounded and an additional evaluation-depth guard refuses excessive composed expressions safely. The existing typed power associativity and arithmetic behavior are preserved; this is not a broader arithmetic-compatibility rewrite.

## Source, caches, history and files

Imported formula caches remain authoritative until an existing real value/type edit invalidates them. Merely opening or formatting a workbook does not replace cached results with this evaluator's output. There is no new persisted calculated-result cache or fake successful Calculate Now operation.

The existing publisher still preserves current workbook caches on format-only changes and invalidates them globally on value/type changes. This evaluator only reads data: it does not mutate raw formulas, cell types, retained number codes, worksheet state, original XLSX bytes, dirty state or history. Native projects keep those fields. XLSX export retains raw formulas and emits `<v>` only for genuinely retained source caches; its existing full-recalculation flags remain intact. After a cache-invalidating edit, an independent `data_only` reader is expected to see `None`, even though the editor can calculate the bounded IF expression. It must not be reported as an independently cached Excel result.

Legacy/native Sheets still use `sheet-formulas.ts` and its prior coercion/unsupported behavior. The existing ambiguous legacy-to-XLSX conversion guard remains in place. Native IF, full text comparison/collation, omitted arguments, dynamic arrays, reference-rewriting expansion and other logical functions are separate work. Insert Rows continues to refuse syntax outside its existing reference-rewriter profile.

## Evidence and root integration

The module changes only the typed evaluator/syntax helper, tests/fixtures and this record. No main, package or workflow code is changed by the module agent. Root must integrate the candidate browser/reader into required checks, run a full build and actual browser regressions, then perform normal PR validation, serialized publication and exact live verification before recording delivery.

The focused regression command covers the new evaluator, XLSX, publisher/cache, legacy conversion, legacy arithmetic, Font/Fill settings, worksheet history and workbook validation: **59 tests passed**. `tsc -b ui-rebuild` passed. No full build or browser execution is claimed here.

`tests/fixtures/independent-if-workbook.xlsx` was authored with openpyxl by loading the existing independent typed workbook and adding raw IF formulas in Ledger E1:E10 plus a cross-sheet IF on Second Sheet E1. It deliberately contains no fabricated calculation caches. It retains the original fixture's typed string `00123`, boolean, formula-looking literal and date/custom format codes. Existing cache-publication fixtures remain unchanged. Another unsupported formula and a genuinely retained unsupported-function cache are tested so IF support cannot erase general unavailable-expression coverage.

`tests/browser-sheets-typed-if.mjs` is a candidate full-app regression: import the independent fixture; inspect actual text/boolean/numeric/lazy results; verify a numeric-looking text result is excluded from the typed selection summary; edit A4 from 2 to 0; verify cross-sheet recalculation; exercise actual Undo/Redo, native/XLSX downloads and fresh reopening. It uses the existing `SHEETS_URL` server override. With `SHEETS_TYPED_IF_ACCOUNT_REQUIRED=1`, it instead serves the compiled build through the local native account fixture and requires a real Guest lease: controlled expiry blocks genuine pointer/keyboard input at the previously focused cell, preserves persisted files, then fixture OTP registration/sign-in restores a genuine authorized cell edit and one-step undo without replaying expired input. It never sends live verification emails. Root owns production workflow execution and actual-origin setup. This additional account path was syntax-checked by the module agent; browser execution awaits the root's shared browser slot.

The unit integration writes genuine engine-exported artifacts to `ui-rebuild/work/sheets-typed-if/`. `tests/validate-sheets-typed-if.py` has independently checked those exports with openpyxl: exact formulas and literal types, retained number codes/original source, full-recalculation flags and absent caches. This engine-export evidence is not browser evidence. Once root runs the browser candidate, validate its actual downloads with:

```sh
python tests/validate-sheets-typed-if.py --artifacts work/browser/sheets-typed-if
```

Paths resolve from the test source; the reader artifact argument is explicit. No AI, paid services, billing changes or publishing bypasses are introduced.
