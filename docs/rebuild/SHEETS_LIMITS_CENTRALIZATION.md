# Phase 1: unchanged Sheets limits

This refactor centralizes existing constants without increasing address extent, storage capacity or supported source sizes. The canvas remains 100 rows × 26 columns; canonical addresses remain A1–Z100; stored cells/formats/codes remain capped at 2600 where those guards already existed. No paging, native-validation tightening, calculation-budget change or new capacity claim is included.

`sheets-limits.ts` is dependency-free. Grid extent and stored-count constants remain separate, as do raw workbook storage and CSV transport byte limits. Existing workbook limits remain 32767 cell units,8192 formula units,2 MiB worksheet text,8 MiB workbook text,512 number-code units and 1 MiB format-code bytes. The 100-entry/4 MiB history budget, calculation work/depth limits, filter 100-value cap, first 100 search results,100000 search-occurrence cap, font/number settings limits and ZIP/XML/source-file budgets retain their original owners and values.

Migrated consumers:

- `sheets-selection.ts`: exact address captures, bounds error and movement clamps.
- `sheets-format.ts`, `sheets-workbook.ts`, `sheets-format-settings.ts`, `sheets-xlsx.ts`: existing address/count/storage checks, codec row/column loops and border adjacency bounds.
- `sheet-formulas.ts`, `typed-sheet-expression.ts`, `sheets-workbook-display.ts`: numeric reference extent or exact existing canonical/typed-reference patterns. Native permissive lexical normalization is retained; no parser is replaced with a stricter parser.
- `sheets-csv.ts`, `sheets-clipboard.ts`, `sheets-native-clipboard.ts`, `sheets-context-selection.ts`: existing CSV transport/address/extent, paste dimensions and context selection.
- `sheets-autosum.ts`, `sheets-fill.ts`, `sheets-insert-rows.ts`, `sheets-sort.ts`, `sheets-duplicates.ts`, `sheets-filter.ts`, `sheets-search.ts`: semantic row/column loop and overflow bounds only. Operation-specific work/text limits remain unchanged.
- `main.tsx`, `model.ts`: existing 100-row DOM count,26 column letters, full-range selection and unchanged bounds messages. No native document validation changes.
- `SheetNameBox.tsx`, `SheetDuplicatesDialog.tsx`, `SheetFilterDialog.tsx`, `SheetSortDialog.tsx`, `SheetsFindReplace.tsx`: identical user-facing bounds text supplied from the central label.

The old JavaScript regexp behavior, including captures and terminal-line-ending behavior, is intentionally preserved. Controls compare old/new matching across A–AA and rows 0..1001, including lowercase, leading zeros, spaces, line endings, dollar signs and malformed tokens. This phase does not silently repair pre-existing validation quirks.

Known next-phase gap: legacy native document validation accepts a raw A101 value even though current DOM does not render it and native `=A101` evaluates `#REF!`. This remains unchanged and is explicitly tested. Actual independently authored 100/101/1000-row XLSX/CSV controls retain their pre-refactor outcomes:100 succeeds;101/1000 refuse wholly. See temporary audit evidence `/tmp/adigun-rows 1000-audit/current-failures.json` and `phase 1-current-failures.json`. No part of this phase advertises larger-ledger support.

Before production verification:197 Sheets/model unit tests and TypeScript passed. Production build/browser/independent-reader evidence is recorded separately below once actually executed.
