# Isolated PDF Form Editing visibility component

Prepared as a PDF-only integration on root Notes release 235a063. The existing ten permanent tab labels/order, source/history engines and Notes guards are preserved. Main adds only document/source-scoped contextual activation; the permanent catalog gains the source-confirmed Edit Form entry. Selected-text markup and AI processing remain paused.

## Public API

```tsx
<PdfFormEditingEntry onActivate={enterFormEditing} disabled={binaryEditBusy} />
<PdfFormEditingRibbon onExit={exitFormEditing} onPan={requestExistingPanMode} blocked={binaryEditBusy} />
```

`onExit` is required. `onPan` is optional: without an actual existing pan-mode connection, it only exposes an inspectable Pan feature panel. The component has no source, page-edit, history, save or publish callback, so it cannot commit PDF changes. Main now owns document/source-scoped activation, inserts the contextual **Form Editing** tab immediately before Adigun AI without reordering the existing ten tabs, and prunes context on source replacement or document closure. Returning via Undo cannot restore an invalidated context. Exit should dismiss the context; it must not close/delete the document. The separate audit `PDF_FORM_EDIT_DESIGN.md` records confirmed source behavior versus proposed return/retention policies.

The catalog exports `pdfFormContextLabel`, `pdfFormContextGroups`, and `pdfFormFieldChoices`. It provides all eleven verified controls, six field choices, both Style choices and twelve Line Width choices: 31 known placements before incomplete font/color menus. Native screenshots show no group captions; empty public captions are deliberate. Internal partitions are not advertised as native group names.

Unknown font lists and palette values are not fabricated. Clean font/fill/border inspection shells expose the source-confirmed control titles. Font Color shows its verified named categories/actions without inventing swatches. Field insertion, typography/color/stroke application and field selection/deletion are not connected to a persistent form engine. Apply remains disabled. No public placeholder/developer-status prose or fake success is added.

Shared OfficeRibbon clean-inspection/keyboard support is a dependency; use the primary agent's integrated shared renderer. The root-coordinated Docs dependency `059b12d4ba8e8079f0169f32449c4a8f49d53532` additionally registers the genuine Circle glyph for the native Radio Button choice. Shared renderer/CSS/helper copies used locally are excluded from this feature commit.

## References and limits

Source: [official Edit Form article](https://help.wps.com/c/wps-pdf-annotation-protection/2080534330899451905-guide-to-using-edit-form-feature-in-wps-pdf?entry=category) and the six linked native screenshots reviewed in the audit. Screenshots use Form Editing, Style, Solid line/Dashed line and Drop-down Menu; article aliases differ. The component uses screenshot labels. No proprietary screenshot, icon artwork or stamp asset is included.

This component supplies inspectable hierarchy and callbacks, not a fully functioning form editor. Native font combobox values, complete font/size lists, exact palette swatches/secondary pickers, field selection handles and persistent AcroForm/widget structures remain open. Named color categories currently appear in clean inspection panels; this is not a claim that the full native palette artwork/interaction is reproduced. Root owns publishing and final combined-release verification; this local branch does not claim the context is live.

## Verification

- `node --experimental-strip-types --test src/pdf-form-context-catalog.test.ts`: ordered source labels/options, no invented visible captions/fonts, unique identifiers and disabled processing.
- `node --experimental-strip-types tests/browser-pdf-form-context.mjs`: self-starting isolated Vite component harness on 4182, with cleanup; optional exact `PDF_FORM_CONTEXT_URL` override. This uses a development fixture to exercise the isolated component separately from current app integration.
- Actual browser at 2027, 1440 and 1024 pixels: activate via keyboard, preserve all ten permanent tab labels/order, contextual placement before Adigun AI, inspect each documented field/style/width choice and unknown-control shell, clean color categories, popup/row geometry, Pan callback and actual Exit, blocked Exit guard, no page errors.
- The harness holds genuine sample PDF source bytes and a real bounded PdfHistory containing a redo snapshot. Full source/saved-baseline/page/zoom/rotation/undo/redo/retained-payload state is compared before/after all UI inspection. No byte/history/dirty mutation is allowed.
- Screenshots and machine-readable report: `ui-rebuild/work/browser/pdf-form-context/`. They are local verification artifacts, not deployed-site evidence or proof of exact native parity.

## Current app integration checks

`tests/browser-pdf-form-editing.mjs` verifies the actual app at 2027/1440/1024: keyboard activation, permanent order, source-known dropdowns, clean disabled-processing panels, exact PDF export byte equality and existing redo preservation, source-edit invalidation without Undo resurrection, document isolation and close/reopen cleanup. A real pending Notes binary save attempts immediate entry in the same JavaScript turn; the context must not activate. Native Exit remains disabled during a blocked component operation, with a second synchronous main busy-ref guard. Existing Note/source/page/pointer code is unchanged by this branch.

Entering this inspection context clears an active annotation creation tool so clicking the PDF cannot accidentally place a note while inspecting form choices. It does not create form fields or change PDF bytes/history. Existing contextual tab retention while switching permanent tabs is an explicit application policy from the audit, not a fully verified native transition claim. The shared Circle-only glyph was temporarily applied for local verification and is excluded/reverted before this feature commit; root supplies the recorded dependency without replacing its pending-dialog fixes.

## Combined delivery candidate

The combined candidate is based on merged Notes release `403e137f30cbbe7e33165486756d8fb4f55d7425`. It includes only the held Form Editing visibility batch and Stamp settings batch, retaining both original frozen commits. Permanent inventory is 124 placements / 82 roots / 24 internal groups; the 31 contextual placements remain separate. Source/page/busy guards and Notes engines are unchanged. The Circle glyph is supplied by the queued shared gallery dependency `904601e` (or its eventual root integration). Local verification uses only a temporary Circle import/registry patch, restored before commit; the shared renderer is not part of this candidate. No publishing is performed here.

Combined candidate verification passed: 34 PDF unit checks, 8 async lifecycle checks, production build; all three browser suites (isolated context, actual app Form Editing and Stamp hierarchy) at 2027/1440/1024; genuine Notes creation/edit/removal/save/reopen and no-op/draft regression; full binary-history browser regression. Independent pypdf readers passed Notes and history exports, and separately read all three unchanged contextual inspection PDF exports as three-page files. Source bytes and redo state are compared exactly in UI inspection. Busy-entry injection is exercised at 2027; ordinary three-width inspection does not pretend to exercise that injection at every width. No source/engine capabilities beyond the two frozen visibility batches were added.
