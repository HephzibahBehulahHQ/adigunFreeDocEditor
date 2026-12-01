# Sheets AutoSum and aggregate choices

Home's split AutoSum control inserts Sum by default and exposes Sum, Average, Count Numbers, Max and Min. The Formulas-tab AutoSum button uses the same Sum command. Each inserts actual formula strings into the cell model and recalculates through the current supported formula engine; these are not fixed example-cell references.

The supported source/destination rules are explicit:

- An empty single destination detects contiguous finite numeric results immediately above it, falling back to contiguous numeric results immediately to its left. Above takes precedence. Text, blanks and calculation errors terminate detection. Existing numeric formulas, including totals, are included; subtotal exclusion is not implemented.
- A selected horizontal row writes its result immediately to the right.
- A selected vertical column or multi-row rectangle writes a result for each column immediately below it. Reversed selections use the same normalized source rectangle. The output cells become selected.
- All result cells must be empty and inside A1–Z100. An occupied cell, boundary overflow or missing implicit numeric source refuses the whole operation before mutation. Existing results are never silently overwritten. A selected trailing blank row/column is not treated as an output marker.

One action is one undoable batch, including multiple output columns. Formulas use raw source addresses and survive native JSON and CSV round trips. Formula bar values, grid results and selection totals derive from those cells. Modal/context guards and existing cell-history limits apply. Source values are not rewritten.

This is the supported AutoSum subset, not exact WPS parity. Formula preview/confirmation, automatic subtotal exclusion, hidden/filtered-cell policies, discontiguous/multiple-sheet ranges, destination overwrite prompting and richer formula syntax remain open. The existing formula engine's numeric coercion, error propagation, rounding and bounds still apply; COUNT counts numeric text in this model and exact WPS coercion is not verified. Other Formulas-tab categories remain incomplete. The dropdown is native and has not undergone browser/reference visual or accessibility comparison.

Verification: four pure tests cover source detection, all functions, reversed rectangles, refusal atomicity, batch history and native/CSV raw formula round trips. `workspace-autosum.test.mjs` exercises the compiled ribbon controls, both entry points, displayed results, batch undo/redo, collision/bounds refusal, saved reopening and native import. Existing history workflow now expects the actual contiguous E2:E8 source at E9 instead of the former hardcoded E2:E7. PR #405 deployed source `605ba8a9ad7c4ff23ee9ca57ce61aa2444acffb6` via Cloudflare run 46663815761. Exact release/entry/assets/capability verification and an independent release fetch passed. This proves code delivery, not actual browser/WPS visual parity. The full suite goal stays active.
