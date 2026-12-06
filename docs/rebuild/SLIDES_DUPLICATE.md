# Editable slide duplication

## Supported workflow

Right-click a slide thumbnail, or focus it and press Shift+F10 / the context-menu key. New Slide, Duplicate Slide and Delete Slide operate on that thumbnail, including an unselected thumbnail. Ctrl/Cmd+D duplicates a focused thumbnail. Duplication inserts immediately after its source and selects the copy. The menu closes with Escape (restoring thumbnail focus), Tab, outside pointer or viewport movement; arrow keys and Home/End navigate available actions.

Duplicate copies the complete supported native slide data: title/content rich text, notes, theme, vector shapes and imported `pptxScene` text, image bytes, styles, crop, geometry and layer order. Deep cloning prevents edits to the copy from mutating its source. Object IDs remain stable inside the copied slide: identity is scoped by document and slide index. Original PowerPoint source bytes and conversion notes stay attached to the document unchanged; downloading the original intentionally excludes subsequent edits and duplicates.

The operation participates in the existing slide undo/redo history, native/browser save and PPTX export. The 200-slide, deck scene-content, 2000 legacy-vector and native document validation limits reject changes atomically. History payload limits still apply. The final slide cannot be deleted. This release adds these three context actions, not the complete WPS thumbnail context menu, and does not add support for previously unsupported imported objects or effects.

## Evidence

- `src/slides-duplicate.test.ts`: deep independence of imported/rich/legacy data, undo/redo, native validation, slide bounds and equal editable exported slide bodies/notes.
- `tests/browser-slides-duplicate.mjs`: independently authored real PPTX input at 1440 and 1024 pixels; context duplicate, selection, undo/redo, edit copy while original remains byte-for-byte identical as native data, unchanged original source bytes, native download, Shift+F10/Escape restoration, Ctrl/Cmd+D, delete, valid editable PPTX output.
- Existing full Slides browser workflow remains a regression check; no processing success is simulated.

## Review corrections

The thumbnail menu prevents browser-native undo/redo and clipboard shortcuts from reaching a previously focused slide editor while a menu button is focused; native input/textarea editing remains available if editable controls are introduced. A structural slide-count change clears document-scoped object selections and stale text-editor targets, including on undo/redo. Index-scoped selections are not transferred to a different slide that happens to contain the same object ID. The browser test types actual text, invokes Undo/Redo/Cut/Paste from the open menu, navigates the menu, and checks that text is unchanged; it also selects an object on slide 2 before inserting a duplicate of slide 1, then checks selection cleanup through undo/redo.
