# Sheets ribbon interface audit

Audit baseline: queued release candidate `f1bbe17`. This isolated increment changes interface presentation and regression coverage, not processing engines.

## Confirmed corrections

- Font Family and Font Size native control wrappers occupied three ribbon rows despite being placed in the first row. Actual browser captures showed their labels crossing Bold/Italic/Underline. Compact first-row wrappers now separate those controls without removing commands or scaling the page.
- Native select arrows duplicated the catalog options arrow. Native controls retain their real options and keyboard operation with one visible companion menu arrow.
- Six declared command placements used the generic fallback icon. The shared renderer now maps ChevronRight, Blocks, Package, ScanText and ArrowRightLeft to their available named icons.

## Browser evidence

`node --experimental-strip-types tests/browser-sheets-ui-audit.mjs` passed against the compiled app at widths 2027, 1440 and 1024 pixels. The self-cleaning preview uses port 4175 only. It is included in `test:browser`.

Across the three widths the test inspected 30 tab views, 87 group placements, 321 top-level controls and 468 nested menu entries. It performed 363 focus checks, inspected nine real native select controls (75 option placements), checked dropdown arrows and icon fallbacks, and checked File menu bounds and its 11 labels. No page errors, overlapping sibling controls, clipped menu labels, viewport-crossing popup panels or reference-width ribbon overflow remained. Narrow widths retain horizontal ribbon scrolling. Thirty actual header captures and detailed geometry are generated in ignored `ui-rebuild/work/browser/sheets-ui-audit/`; those artifacts are reproducible, not source fixtures.

The native select checks preserve enabled and disabled options; visibility is not evidence that an unavailable engine works. Existing formatting behavior also passed all nine `browser-sheets-format.mjs` scenarios against the same built app on port 4175, including native save/reopen, raw formula CSV export, mixed history and AutoSave. The production build and `git diff --check` passed.

## Reference and scope limits

The owner supplied detailed Docs and Slides screenshots, but no matching complete desktop Sheets screenshot set for all tabs, groups and dropdowns. The available Sheets specification and official-help notes support the current known inventory, not an exact pixel or version-parity claim. Tools and Premium remain explicitly supplemental suite menus under the owner's rule; their exact current WPS Sheets ordering is unverified. Missing version-specific galleries, presets and unprovided submenu details remain reference gaps.

This test opens known menu paths without invoking processing commands or AI features. It does not certify calculations, export engines, external clipboard interoperability or every WPS feature. Functional gaps remain tracked in `SHEETS_COMMAND_STATUS.*`. AI work remains paused.

A shared File-menu Escape/focus defect was confirmed and assigned to the Docs agent's separate shared-interface increment. This Sheets commit does not claim that separate fix.
