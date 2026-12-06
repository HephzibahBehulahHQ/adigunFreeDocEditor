# Docs Caption settings fields

Small source-evidenced References options batch. It fills the existing unsupported Captions settings route without adding or replacing a document-processing engine. Existing genuine toolbar, link/bookmark/cross-reference and other primary commands are unchanged. No main.tsx or shared-renderer source is edited; prior frozen batches/checklist remain unchanged.

## Evidence inspected before implementation

[Official WPS Caption guide](https://help.wps.com/c/wps-docs-references-toc/2104741989160964098-wps-docs-caption-feature-user-guide?entry=category) plus its actual screenshots:

- [Caption dialog](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/28d1c7e48d894c369f0f958780a59ac8.png): field order, exclusion checks and label/numbering actions.
- [New Label](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/2a4aaf1e73bf4645a51f33b4f03460be.png): label input, empty-value prerequisite and OK/Cancel.
- [Caption Numbering](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/69e111ad80c74dcb93e18d559560a1e7.png): format, chapter inclusion, heading style, Arabic-number option, separator and explanatory examples.

## Local interface behavior

The main body follows the verified order: caption text, label, position, two exclusion checks, then label-management/numbering actions. New Label and Caption Numbering open named local subpanels. Main fields are disabled while a subpanel is active; keyboard focus stays in the subpanel. Escape/Cancel returns to its trigger without closing the outer panel. The existing shared wrapper still owns outer Cancel/Close/Escape and focus restoration.

New/custom label editing and deletion modify only this dialog's draft options. Numbering has a separate temporary draft: subpanel Cancel discards it, while subpanel OK retains it locally for further editing. Outer cancellation discards everything. Empty new names cannot be confirmed; duplicate names give a normal input error. Local names are limited to 80 characters as a UI draft budget, not a claim about WPS's native limit.

The shared Apply action stays disabled. No caption text, automatic counter, numbering field, object attachment, persistence or export is written. No success toast is shown. Caption text starts empty instead of inventing an existing object counter. The Examples row is the explanatory illustration from the reference, not document data or an implemented counter preview.

## Inventory and geometry boundaries

The label choices combine the image's observed Image label with Figure/Table/Equation from the official guide. They are a source-known subset, not a complete native inventory or verified order. Number formats list only the two examples explicitly described in the guide. Unopened heading-style/separator inventories remain editable draft fields rather than invented preset lists. Their observed initial values come from the inspected screenshot.

Subsettings are inline named groups inside the existing clean modal contract; the native screenshots use separate child windows. Exact native child-window/footer geometry is not claimed. Source labels and field order are retained, and public development-status prose is absent. Runtime ribbon catalog/launcher counts are unchanged by this settings-body increment.

## Verification

`tests/browser-docs-caption-settings.mjs` runs actual Chromium at 2027, 1440 and 1024px. It checks field choices, local caption drafts, custom-label validation/add/delete, numbering prerequisites/confirm/cancel, nested Enter/Escape/Tab/Shift+Tab focus behavior, outer Cancel/Close/Escape/reset/focus, no overflow and clean copy. It compares document HTML/JSON, selection, dirty state, history counts and undo/redo availability throughout. Genuine toolbar Bold plus Undo runs after closing the settings.

The test is wired into `test:browser`; captures/report are saved under ignored `work/browser/docs-caption-{settings,label,numbering}-<width>.png` and `docs-caption-settings-report.json`. Passing results belong to the frozen commit evidence, not merely this document.
