# Slides Font Apply — bounded profile

The Font settings launcher connects only selected text in the active native title/content editor or imported PowerPoint text editor. Supported fields are Latin font family (Calibri, Arial, Times New Roman, Inter), Regular/Bold/Italic/Bold Italic, 1–400 point size with at most two decimal places, and six-digit RGB color. Mixed selected values are explicit empty fields with Mixed text, including color. Changes are drafts until Apply; unchanged fields are omitted. Unsupported Asian fonts, underline settings, effects, and character spacing remain disabled.

The engine emits one transaction for the changed fields and leaves other text marks intact. The application binding must commit slide history before and after the operation to provide one undo entry. Original import source, scene geometry, notes, other objects, other slides, and all unchanged fields remain outside the patch.

## Shared application binding

`SlidesRibbonConnected` accepts optional `fontSettings: SlideFontSettingsBinding` from `slides-font-settings.ts`:

- `identity(): unknown` returns a stable, non-null token for the current editable account lease, document/model revision, slide, and editor target; return undefined when unavailable.
- `apply(editor, operation): boolean` rechecks current editor/account/busy guards, commits history, executes operation once, commits history, and refreshes tools. It must return false without executing operation if any guard fails.

The dialog checks current binding through latest props and independently captures editor identity, exact selection, document object, and editor transaction revision. Selection/document changes followed by a return to the original range still reject the old snapshot. Missing binding leaves Apply disabled.

## Checks

Validated locally with the root-owned main/account-layer patches applied temporarily (excluded from module commits):

- `node --experimental-strip-types --test ui-rebuild/tests/slides-font-settings.test.mjs ui-rebuild/src/slides-text-settings-catalog.test.ts`: 8 passing checks covering mixed values, all four styles, partial ranges, mark preservation, one transaction, bounds, stale identity/busy/selection/document guards, metadata-only focus, inherited computed typography and parent refusal.
- `VITE_PRODUCT_TRIALS=true npm run build` from `ui-rebuild`: passed.
- `SLIDES_FONT_ACCOUNT_REQUIRED=1 node ui-rebuild/tests/browser-slides-font-apply.mjs`: passed against the compiled production build and existing native account Worker fixture. Genuine native/PPTX save and fresh-document reopening, mixed-color size-only patch, unchanged fields/notes/objects/slides/source, one undo/redo, original byte equality, stale selection, guest expiry and OTP reauthentication were exercised. Every reopen waits for a new document UUID to avoid reading the previous editor.
- `python3 ui-rebuild/tests/validate-slides-font-apply.py`: independent python-pptx confirmed native export (5 slides, Arial 31.5pt, #123456, bold+italic) and imported export (2 slides, Arial 29pt, #654321, bold+italic).

Artifacts and reports are under `ui-rebuild/work/browser/slides-font-apply/`. All new artifact/fixture paths resolve from `import.meta.url` or Python `__file__` and work from the repository root. The historical multi-width text-settings audit was updated for disabled unsupported Font fields, but its final rerun was interrupted for root's higher-priority browser slot and has no passing report yet. That audit remains a root integration check. No complete Font/Paragraph or WPS parity claim is made; publication remains root-owned.

Root binding extends the common access epoch with the slide index and current text editor target, and checks both current refs immediately before applying. It excludes expired or blocked contexts and preserves the existing slide history owner. All other shared account/file/cache changes from preceding releases are retained. Normal package, production-account and independent-reader regression commands are included by root; this remains a bounded Font profile rather than complete presentation parity.

Root integrated production build, production account-mode browser and independent PPTX reader pass with the final common-target/index epoch binding. The formerly outstanding historical text-settings audit now passes at2027/1440/1024, including documented fields, unsupported-disabled controls, paragraph drafts, native keys, focus and unchanged saved data/history. This is local/root integration evidence, not production delivery.
