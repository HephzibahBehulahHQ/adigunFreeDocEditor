# Selected-text Squiggly — bounded candidate

Authority: `specifications/workspaces.txt` Module 4 Comment explicitly names Squiggly; existing command `pdf-squiggly` is exposed in the Comment text-markup group. This increment connects that control to the existing genuine PDF.js selected-text markup pipeline. Insert Pages remains a proposal.

The operation writes a standard `/Squiggly` annotation, QuadPoints, blue color, printable flag and a vector Form appearance into the actual source PDF. Each selected region receives a cubic wave near its lower edge; all control points and half-stroke stay within the region. At most 128 cycles (256 cubic segments) per region and the existing maximum 100 regions bound appearance complexity. The existing 500-annotation/page, 8 MiB output, parsed-object and page limits remain. No raster flattening, area-drag fallback, OCR, content editing or full WPS parity claim is made.

`PdfRibbon.tsx` enables only this existing command when the selected-text callback exists. It uses the same selection prerequisite and error as Underline/Strikethrough. `PdfSourceViewer.tsx`, `main.tsx`, selection capture, history/account/busy mechanisms, shared ribbon, package and workflows are unchanged. Existing guards invalidate source/page/zoom/rotation/mode/busy selection and refuse stale asynchronous publication; this increment does not claim new account enforcement beyond that existing path. Existing annotation/page streams are preserved. Editing/removing existing Squiggly and arbitrary rotated/skewed glyph reconstruction remain outside this subset.

## Local evidence

Four markup units pass: all four standard subtypes/multi-region quads, malformed/excessive selection refusal, bounded tiny/wide cubic geometry and existing-underline retention. `tsc --noEmit` passed.

`node --experimental-strip-types tests/pdf-squiggly-fixture.mjs` creates actual PDFs from an original sample containing a sticky note, then Underline and two-region Squiggly. `python3 tests/validate-pdf-squiggly-fixture.py` with independent pypdf passed `/Squiggly`, 16 quad coordinates, 202 bounded cubic segments, no raster XObject, original page streams and existing note/underline invariants. Artifacts live under ignored `ui-rebuild/work/pdf-squiggly-unit/`. This is engine evidence, not browser or publication evidence.

## Pending root gates

After an explicitly allocated build/browser slot: production-trials build, `node --experimental-strip-types tests/browser-pdf-squiggly.mjs`, then `python3 tests/validate-pdf-squiggly.py`. The browser candidate uses actual pointer-selected text at rotated125% view, missing/stale-page selection refusal, actual downloads, undo/redo exact bytes and native/laptop reopen. The independent reader checks those actual binaries, wave Form operators/geometry, QuadPoints and unchanged page streams. These candidate scripts have only been syntax checked, not run yet.

Rerun existing selected-text markup, note movement, Find and binary-history regressions as root requires. Check keyboard command activation and conventional wave appearance in the actual renderer. Normal checks, publication and exact live verification remain root-owned and pending. No new build/browser/deployment was started for this module candidate.
