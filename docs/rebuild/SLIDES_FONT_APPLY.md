# Slides Font Apply — bounded profile

The Font settings launcher connects only selected text in the active native title/content editor or imported PowerPoint text editor. Supported fields are Latin font family (Calibri, Arial, Times New Roman, Inter), Regular/Bold/Italic/Bold Italic, 1–400 point size with at most two decimal places, and six-digit RGB color. Mixed selected values are explicit empty fields with Mixed text, including color. Changes are drafts until Apply; unchanged fields are omitted. Unsupported Asian fonts, underline settings, effects, and character spacing remain disabled.

The engine emits one transaction for the changed fields and leaves other text marks intact. The application binding must commit slide history before and after the operation to provide one undo entry. Original import source, scene geometry, notes, other objects, other slides, and all unchanged fields remain outside the patch.

## Shared application binding

`SlidesRibbonConnected` accepts optional `fontSettings: SlideFontSettingsBinding` from `slides-font-settings.ts`:

- `identity(): unknown` returns a stable, non-null token for the current editable account lease, document/model revision, slide, and editor target; return undefined when unavailable.
- `apply(editor, operation): boolean` rechecks current editor/account/busy guards, commits history, executes operation once, commits history, and refreshes tools. It must return false without executing operation if any guard fails.

The dialog checks current binding through latest props and independently captures editor identity, exact selection, document object, and editor transaction revision. Selection/document changes followed by a return to the original range still reject the old snapshot. Missing binding leaves Apply disabled.

## Checks

`node --experimental-strip-types --test ui-rebuild/tests/slides-font-settings.test.mjs` verifies mixed values, mark preservation, single update transaction, bounded validation, stale identity/busy/selection/document guards. Actual browser save/reopen and independent PPTX-reader acceptance require the root-owned main binding; unit checks alone do not establish end-to-end delivery. No complete Font/Paragraph or WPS parity claim is made.
