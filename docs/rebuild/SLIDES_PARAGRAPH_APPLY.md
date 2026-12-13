# Slides Paragraph Apply — alignment only

The current Slides schema, text engine and native/PPTX writers support paragraph `textAlign`. They do not persist line spacing, indentation or paragraph direction: the imported PowerPoint parser currently warns that line/paragraph spacing or tab stops may differ. Adding those fields would require a separate schema/import/export increment. This bounded change connects only Left, Center, Right and Justified in the Paragraph launcher. Distributed, direction, indentation and spacing remain visible and disabled.

A genuine text selection is required, matching Font Apply. Alignment applies to whole paragraphs intersected by that selection, including text outside the partial character range within those paragraphs. Unselected paragraphs, rich text marks, other text/objects, geometry, notes, other slides and retained source are outside the alignment patch. Mixed alignment is explicit. Inherited alignment is read from actual paragraph CSS (including start/end direction resolution), rather than an invented default. Choosing the existing effective alignment makes no transaction/history entry.

The existing `fontSettings` binding is reused without main or shared ribbon changes. The common editor/document/selection revision guard is extracted into `captureSlideTextSettings`; Font retains its previous wrapper/read values. Both dialogs check immediate latest account/model/busy identity through the existing binding. Selection away-and-back, document/editor change, collapsed selection and stale account identity reject a held draft. One engine transaction is surrounded by the binding's existing history commits. Parent-refused/reverted changes report failure.

## Current checks and remaining gates

- `node --experimental-strip-types --test ui-rebuild/tests/slides-paragraph-settings.test.mjs ui-rebuild/tests/slides-font-settings.test.mjs ui-rebuild/src/slides-text-settings-catalog.test.ts`: 12 passed (4 paragraph, 6 Font, 2 catalog).
- `ui-rebuild/node_modules/.bin/tsc -b ui-rebuild`: passed.
- `ui-rebuild/tests/browser-slides-paragraph-apply.mjs` is prepared for the production account fixture. It checks mixed/partial paragraph scope, untouched marks/data, no-op history, one undo/redo, real native/PPTX reopen with new document identities, source/geometry preservation and stale selection/account expiry. It has not yet run; root owns the serialized build/browser slot.
- `ui-rebuild/tests/validate-slides-paragraph-apply.py` is prepared to independently read actual browser-produced native/imported PPTX exports with python-pptx; not yet run.
- The historical text-settings audit retains its fields/options/order/visibility/native shortcut/Cancel/focus checks, with only paragraph controls/Apply expectations updated to the newly bounded support. Its updated browser run remains pending.

All new artifact paths resolve from `import.meta.url`/`__file__`, independent of the caller's working directory. No full Paragraph engine, line-spacing processing, complete WPS parity or publication is claimed. AI remains paused; root owns shared integration and publishing.
