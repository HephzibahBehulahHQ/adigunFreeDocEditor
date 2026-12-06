# Standard PDF sticky-note editing increment

Current-main preparation from `eab4c46`, reusing the previously isolated Notes implementation while preserving the shipped Link hierarchy, shared file/laptop/synced-folder code and all existing permanent PDF tabs. Main, model, shared renderer and dependencies are unchanged. Root coordinates publication; AI processing remains paused.

## Source and functioning profile

The owner's [PDF workspace specification](specifications/workspaces.txt), Module 4, explicitly requests Home Add Comment and Comment Sticky Note. This increment connects those existing commands to genuine standard PDF `/Text` annotations, not canvas-only text or flattened page images. It does not claim exact native note-popup placement/UI parity.

A click on a rendered page opens a bounded comment editor. Save Note creates the actual annotation with Unicode `/Contents`, `/Name /Note`, unique identity and vector appearance; the existing PDF source/history commit path receives its bytes. Page notes are read back from the PDF renderer. Existing indirect Text annotations can be edited or removed. Plain-text editing removes stale `/RC` rich text so readers do not continue displaying an old rich comment. Removal also unlinks associated `/Popup` page annotations while preserving unrelated annotations.

An unchanged plain comment with no rich `/RC` is an exact binary no-op: no new history state, dirty baseline change or loss of pending redo. A same-plain-text edit with `/RC` still removes that stale rich field, so it remains a genuine modification.

## Transaction and draft behavior

- Retain per-document busy checks, source/alive async checks, pointer-owner/disabled guards, view zoom profile and annotation view-rotation preservation. Reject starting a stale note draft commit after its page/source changes.
- Draft text stays local until Save Note. Cancel, Escape and page changes discard the draft without changing PDF bytes/history. It is not automatically included in a file save before Save Note.
- Ctrl+Z/Y within the note editor's fields/buttons cannot reach global PDF history; textareas retain their native text undo. Ctrl+S within that editor does not fake saving the pending note or change the project's saved baseline. Escape cancels an idle draft.
- Changing annotation mode/color or becoming disabled cancels an active pointer gesture. Note placement accepts only its owning pointer and does not display a misleading rectangle-drag preview.
- Persistent edits use the existing bounded immutable binary history. Parent history-budget rejection surfaces an actual error instead of committing partially updated source.

## Saving and verification

Current-main actual browser tests create/read/edit/delete notes, cancel and change page with a pending draft, exercise Ctrl+Z/Y/S and Escape guards, preserve redo through unchanged edits, undo/redo actual annotation bytes, save/reopen native projects, and save/reopen an actual `.pdf` through **Save to laptop**. Laptop PDF bytes must exactly match the current edited source, not a rendered screenshot or stale original.

`tests/validate-pdf-notes.py` independently parses those exported PDFs with pypdf: Text subtype, Unicode contents, vector appearance, geometry/identity preservation on edits, unchanged original page content, deleted annotations, native/laptop reopen, exact no-op bytes and unchanged underlying PDF after draft keyboard operations. Existing binary history and area-annotation navigation/rotation readers remain acceptance gates.

Relevant local checks: all PDF unit tests; real PdfRibbon/PdfAreaOverlay lifecycle tests including no-op redo, stale-source, busy release, owner-pointer and mode transitions; application build; actual Notes, area annotations, history and counted ribbon browser profiles. The Notes browser and reader are added to the existing normal test/release commands without removing any prior product/file gates.

## Limits

Comments are plain text, up to 2000 UTF-16 code units; the supported page annotation array is bounded at 500. Existing-note editing identifies indirect standard Text annotations, not arbitrary objects. Movement/resizing, rich note formatting, authors/status/replies and exact native annotation-management UI remain open. No signed-form preservation guarantee is made. Annotation removal is not secure redaction or private-data erasure: undo snapshots and unreferenced PDF objects may retain prior content. No AI, conversion, signature, encryption or other processing engine is added.
