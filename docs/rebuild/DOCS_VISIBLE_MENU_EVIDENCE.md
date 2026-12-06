# Docs source-backed menu expansion

This bounded followup adds 31 command placements to the original 276 catalog placements, plus the three Home settings launchers from the prior batch. Original screenshot inventory remains separately available; additions live in `docs-visible-menus.ts` so known screenshot contents are not silently rewritten. Source screenshots show closed menus; exact opened-menu ordering is not claimed. Processing status is recorded here only, not in public menus or feature panels.

| Parent | Added choices | Evidence | Processing |
| --- | --- | --- | --- |
| Home Underline | More Underlines | Official Writer underline tutorial | Draft Font settings; Apply disabled |
| Home Strikethrough | Emphasis Mark | Same tutorial | Draft settings; Apply disabled |
| Home Bullets | Custom Bullets | Official Docs Bullets/Numbering guide | Draft settings; Apply disabled |
| Home Numbering | More Numbering → Custom, Advanced, Multi-level Numbering | Same guide; hierarchical settings paths | Draft settings; Apply disabled |
| Insert Table | Insert Table, Draw Table, Convert Text to Table, Table Templates | Official Table guide | Insert Table retains genuine existing dialog; remaining settings Apply disabled |
| Insert Breaks / Page Layout Breaks | Page Break, Column Break, Line Break, Next Page Section Break, Continuous Section Break, Even Page Section Break, Odd Page Section Break | Official page-break guide | No new processing wired; existing ordinary page-break routes remain intact |
| Page Layout Watermark | Confidential, Do Not Copy, Draft, Sample, Insert Watermark, Remove Watermark | Official watermark guide | Draft watermark settings; Apply disabled |

## Existing engine preserved and exposed

The Table dropdown now includes an actual keyboard-operable 10×8 grid, reusing `insertDocsTable` within `runDocsAction` for an isolated undo boundary. It retains existing document content, including an existing table, and keeps the original Insert Table dialog reachable. **Correction to earlier audit:** `DocsInsertPanel` already contained a real 10×8 grid inside the dialog. The missing behavior was the grid directly in the ribbon dropdown; it was inaccurate to state that no hover grid existed anywhere.

Shared optional `renderMenuHeader(ownerId,close)` adds this gallery without replacing existing generic menu items or inventing a second processing engine. The grid supports mouse hover, arrows, Enter, Escape through the parent menu, and explicit cell labels. This is a genuine existing-engine route, not a simulated success.

## Sources and version boundaries

- [Official Writer underline/strikethrough tutorial](https://www.wps.com/academy/how-can-we-add-underline-and-strikethrough/1861450/): further underline settings and emphasis-mark path. No unverified full underline-style list was invented.
- [Official Docs Bullets and Numbering guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742037475151873-guide-to-using-bullets-and-numbering-in-wps-docs?entry=category): customization, advanced positions and multi-level settings. Current source mixes collaboration/desktop terminology; labels are normalized to readable English, exact source-version gallery ordering remains unknown.
- [Official Docs Table insertion guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742026842591234-wps-docs-table-insertion-feature-guide?entry=category): grid, dimensions, drawing, conversion and templates. Owner's written 10×8 overrides this guide's different grid dimensions. Source indicates conversion through an Insert Table settings path; this first bounded menu exposes its route directly, so exact nested parity remains incomplete.
- [Official Docs page-break guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742006877704194-wps-docs-collaboration-mode-guide-to-inserting-page-breaks?entry=category): page/column/line and four section-break variants. No section engine is claimed.
- [Official Docs Watermark guide](https://help.wps.com/c/wps-docs-page-layout/2104742044429307906-wps-docs-watermark-feature-guide): preset identifiers, insert/remove, text/image, font/color/size/layout and image scaling/washout settings. Source images were not used to invent unspecified template previews.

## Verification

`tests/browser-docs-hierarchy.mjs` traverses every added leaf at 2027/1440/1024, checks nested Numbering, clean settings/disabled Apply and document/history invariance, and exercises actual grid insertion plus Undo/Redo while preserving an existing table. `browser-docs-visibility.mjs` follows the expanded runtime menus to keep its source-empty-dropdown assertions meaningful. Source-unknown choices and contextual menus remain open reference gaps; this batch is not complete WPS parity.

## Current-main functional integration

Rebased as an isolated port on `eab4c4648a2a78f45ffb1d78ff08b5bd2cfd4baf`, preserving the public-tooltip sanitizer, picture-request busy guard and current Office original-source workflows. The grid is exposed only for an editable Docs engine. Actual table insertion/Undo/Redo is checked at 2027, 1440 and 1024 pixels; all 31 source-backed added placements are unique and the original 276 remain present. Counts describe menu coverage, not processing completeness. Settings Apply remains disabled where no engine is connected.

`DOCS_GRID_ONLY=1` runs the focused genuine Table route without repeating the 90 added-leaf visibility cases; ordinary CI runs the complete test. Generated captures/reports remain local under `ui-rebuild/work/browser`. Existing original Table dialog, formatting, file-source metadata and account code are unchanged.

Shared feature dialogs also suppress native undo/redo and clipboard defaults on buttons and other non-text controls, so they cannot edit the document behind an open settings panel. Actual text fields retain native editing. `browser-ribbon-modal-shortcuts.mjs` verifies imported slide text, underlying undo/redo and zero page errors; the real-component keyboard test checks button/checkbox isolation, text/textarea defaults and uncaught handler errors. This is a shared safety behavior, not a new processing engine.

## Review/settings followup

Nine further menu placements bring the source-backed runtime catalog to 316 commands (original 276 + first 31 + these 9), plus three Home launchers. Track Changes adds Options and Collaboration paths; markup display exposes the four documented states; Show Markup exposes Use Balloons → Show All Revisions Inline. More Columns exposes the documented number/equal-width/separator/scope settings. Existing Restrict Editing opens ordinary draft permission fields with all enforcement operations disabled. No protection, revision tracking, collaboration session or document mutation is simulated.

Sources: [Revision guide](https://help.wps.com/c/wps-docs-review-commenting/2104741980990459905-wps-docs-revision-feature-user-guide?entry=category), [older Writer tracking options details](https://help.wps.com/articles/how-to-track-changes-to-document-in-writer-2016), [Restrict Editing guide](https://help.wps.com/c/wps-docs-review-commenting/2104741985713246209-wps-docs-restrict-editing-feature-user-guide), [Columns guide](https://help.wps.com/c/wps-docs-page-layout/2104742039970762754-wps-docs-column-feature-guide), [Page Layout scope settings](https://help.wps.com/c/wps-docs-page-layout/2104742043724664833-wps-docs-page-layout-feature-guide). Screenshot labels and translated help labels differ for markup display; exact version-specific text and order remain a reference gap. Review color fields are corroborated by the older Writer guide, not claimed as pixel parity with an unopened 2026 dialog.

The current-main Review/Columns port is isolated on `06ca667`. `browser-docs-review-columns.mjs` verifies all three settings bodies at 2027/1440/1024 after actual editor typing: local number/color/checkbox/scope drafts, disabled Apply/enforcement, bounds, Close/Escape/trigger focus, native undo/redo/clipboard isolation on non-text controls, unchanged Docs JSON and undo/redo availability, and ordinary editor Undo/Redo afterwards. The scope select has an explicit “Apply to” accessible name. No revisions, document columns, document protection or collaboration engine is claimed. Shared ribbon/native-keyboard guards and original-source file workflows are unchanged.
