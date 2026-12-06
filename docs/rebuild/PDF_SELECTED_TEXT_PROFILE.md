# Existing selected PDF text compatibility release

This candidate ports only frozen `e1cff230a628cdd5203fe5f300eded6717edf984` and `3f29b0b` onto final settings/Notes base `ecb125f4707629aa280c384f41f188f8ef2538ff`. It does not add another engine or change the owner's permanent menu order. All prior frozen references remain intact.

## Bounded actual behavior

Select Text uses the installed PDF.js TextLayer for genuine selectable page text and native clipboard copy. It is not OCR, PDF content editing or reading-order reconstruction. Pages with no text expose no pretend text. The text layer is present only in selection mode and is removed for Notes and area drawing.

Selected Highlight, Underline and Strikethrough write standard Highlight/Underline/StrikeOut annotations with QuadPoints and vector appearance streams into the real PDF source. No raster flattening is used. Highlight retains the already existing explicit area-drag fallback; it must not be called text selection. Existing markup editing/removal and complete native visual parity remain outside the profile. At most 100 bounded selected regions and the existing 500-annotation page limit are accepted.

The current Notes form keyboard isolation, source/page draft cleanup, pointer ownership and binary history are retained. The current supported zoom profile is used. Prepared selection is invalidated on source identity, page, zoom, rotation, mode or busy changes. Main verifies exact document/source and synchronous busy ref; async markup completion verifies the original source/page/zoom/rotation. A late or stale selected range cannot be committed to another page/source. No AI, conversion, paid service or standalone Tools work is included.

## Current verification

Production build and 36 PDF unit / 8 lifecycle checks passed. Fresh actual Chromium checks cover pointer selection/native clipboard, 125% zoom, 90/180/270-degree view rotations, per-document mode, image-only/blank pages, unchanged source while selecting; actual pointer-selected Highlight/Underline/StrikeOut at rotated 125% view, color, bounds, undo/redo, native save/reopen, missing-selection refusal and captured-page-one-range/navigation-to-page-two refusal without history. Independent pypdf checks annotation subtypes, QuadPoints/bounds, vector appearance, unchanged original page streams, undo/redo and native reopen. Existing Notes and binary-history regressions are required in this candidate as well.

Local browser artifacts are under ignored `ui-rebuild/work/browser/`; CI browser and independent-reader gates are wired in the existing test/free deployment workflows. Root alone publishes and verifies live delivery. The temporary Circle-only local glyph patch is excluded from this candidate; the queued shared gallery dependency supplies it.

The candidate's existing area-annotation browser/independent reader, current Notes browser/independent reader, full binary-history browser/independent reader and three-width actual app Form Editing/Stamp hierarchy regressions also passed. Area checks include intrinsic/view rotation and pending-binary navigation refusal. No source/history/Notes/pointer implementation was replaced.

Fresh final encryption/settings and isolated Form context browser suites also passed at 2027/1440/1024, including masked draft/source-replacement cleanup, no storage/network changes, busy inspection guards, ordinary public labels, exact binary/history invariance and keyboard/focus behavior. Verification is local candidate evidence; publication/live status is not claimed by this document.
