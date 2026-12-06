# Docs visibility-first increment

Base `fdb5e778`; supersedes the earlier requirement to hide unsupported processing behind disabled controls. The owner now requires inspectable interface scaffolding before all engines are connected.

## First bounded batch

- Opt-in shared `OfficeRibbon inspectUnavailable` keeps unavailable leaves clickable for inspection; they open a clean options panel with disabled Apply and never invoke the document-processing callback.
- Source-marked split parents retain dropdown arrows even when exact choices are unknown. Such arrows open an options shell; unknown choices are recorded only in this repository rather than invented.
- Existing working split primary actions, native fields, known menus and formatting are preserved. Native custom fields keep their single dropdown arrow.
- `OfficeRibbonGroup.launcher` exposes source-backed corner dialog launchers. Docs Home Clipboard, Font and Paragraph launchers are now visible with settings panels with disabled Apply. These three launcher placements supplement the existing 276 catalog command placements.
- Modal Escape/backdrop close, focus trapping/restoration and editor-hotkey isolation prevent inspection from editing the document.
- Optional `separatorBefore` draws source-backed menu separators without adding fake command placements.

API: `inspectUnavailable?:boolean` defaults false for independent product migration. `renderPlaceholder?:(item:OfficeRibbonItem)=>ReactNode` renders body content inside the shared modal; wrapper owns close, focus and disabled Apply. The latest owner correction forbids public implementation-status/reference-gap labels; all such information stays in this repository. `OfficeRibbonGroup.launcher?:OfficeRibbonItem` follows ordinary actual/pending command routing.

## Scope and gaps

This does not claim complete WPS parity. Source-unknown dropdown contents remain explicitly unknown; this batch does not invent contextual command inventories, process AI requests, or connect new document insertion. Expanded authoritative menus and interactive galleries belong to the next small batch. The independent hierarchy audit `e761502` documents source conflicts, official WPS links and confirmed gaps.

Browser verification: `tests/browser-docs-visibility.mjs` uses Chromium at 2027, 1440 and 1024px, traverses all nine tabs, inspects source-marked unknown menus and options panels, checks Escape/focus and editor shortcut isolation, validates one native arrow, and exercises genuine Bold plus Undo. It saves a machine-readable report and captures under ignored `work/browser/`. Test results are reported with the commit; merely adding this test is not a pass claim.
