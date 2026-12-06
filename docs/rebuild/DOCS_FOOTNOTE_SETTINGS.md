# Docs Footnote and Endnote settings fields

Source-backed References settings increment. This adds the source-confirmed Footnotes/Endnotes group corner launcher and local settings fields only. No document annotation engine, main.tsx edit, shared-renderer edit, remote operation or AI is included. Earlier frozen batches and checklist are unchanged.

## Primary evidence inspected

- [Desktop Footnote guide](https://help.wps.com/c/wps-docs-references-toc/2104741987936227329-wps-docs-footnote-feature-user-guide?entry=category) and its [actual dialog screenshot](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/a807bf9311574b80a6e7a0c425b87379.png) establish the group corner launcher, dialog name, field organization and operation buttons.
- [Footnote/Endnote guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742016189059073-wp-docs-collaboration-mode-footnote-endnote-usage-guide?entry=category) and its [settings screenshot](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/6170348f76b54c53836a6c068977f7a6.png) corroborate number-format examples, numbering methods and section/application scope. The screenshot shows distinct footnote/endnote numbering lists.

The desktop image was visually inspected before implementation. The References corner launcher has ID `docs.references.footnotes.dialog` and label **Footnote and Endnote**. Existing annotation-insertion buttons are not redirected into this settings operation or enabled as simulated document insertion.

## Fields and behavior

The body follows the desktop order: Location, Format, Apply Changes. Location has note-type radio choices and the two corresponding position selectors. Format contains numbering pattern, custom mark with Symbol action, start number and numbering method. Application scope follows. Conversion, symbol selection and insertion processing remain disabled, along with shared Apply. Cancel, Escape and Close discard drafts and restore the launcher focus.

Footnote and Endnote settings are independent local drafts. Keyboard radio navigation switches modes without losing the other mode's choices. Footnote positioning uses the documented bottom/below-text locations; the endnote location list contains only the observed end-of-document value. Footnote numbering has continuous/section/page methods; Endnote uses continuous/section, matching the inspected screenshot. Application scope uses the documented whole-document/current-section choices.

## Explicit scope gaps

- Complete native number-format inventories, other endnote positions, conversion choices and symbol-picker details are not established by these closed desktop controls. Only three corroborated number-pattern examples are listed; this is not a complete native style inventory.
- The numbered annotation content, section-aware numbering, insertion, conversion, persistence and export are not implemented in this batch. Their controls cannot apply changes or report success.
- Shared panel title/footer geometry differs from the native dialog; no complete pixel-parity claim is made. The settings body reuses the existing shared modal contract.
- The runtime catalog remains 316 command entries; this is one additional corner launcher beyond the three Home launchers. Placement counts do not measure completed processing.

## Verification

`tests/browser-docs-footnote-settings.mjs` runs actual Chromium at 2027, 1440 and 1024px. It verifies source field order, independent drafts and reset, keyboard radio switching, mode-dependent choices, disabled processing, clean public copy, no horizontal overflow, Cancel/Close/Escape and focus trapping/restoration. It compares document HTML/JSON, selection, dirty state, history event counts and undo/redo availability throughout. Genuine toolbar Bold plus Undo is checked after the settings close.

The test is wired into `test:browser`; captures/report are saved under ignored `work/browser/docs-{footnote,endnote}-settings-<width>.png` and `docs-footnote-settings-report.json`. Passing results are reported with the frozen commit evidence.
