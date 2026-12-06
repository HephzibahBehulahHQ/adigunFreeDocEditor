# Docs Page Color

Page Layout → Page Color edits a persisted solid RGB page background. The real popover offers a small named palette, native color picker and six-digit RGB field; invalid values do not mutate the document. No Color removes the optional value. The source screenshot confirms the command but does not show its opened palette; exact WPS palette contents and geometry are not claimed.

The optional `pageLayout.pageColor` uses `#RRGGBB`. Existing native files without the field keep their previous defaults. Page color is recorded in the same ProseMirror document-layout history as margins/orientation, with one isolated action boundary. Text and HTML stay unchanged. Native save/reopen retains the value. Read-only and invalid layouts reject mutations.

The editor paper uses the stored color. Eye Protection remains a temporary screen-view overlay and is excluded from print output. Print media uses the persisted page color with exact-color CSS hints; real browser printing still depends on background-graphics settings and printer configuration and margins. A Chromium-produced PDF with backgrounds enabled is part of verification; no print-success simulation is provided.

DOCX export writes genuine `w:background w:color` metadata before the body, and the importer preserves explicit six-digit RGB colors. Word/other consumers may require background display/printing options. Background theme effects, gradients, images/drawings, alpha and multi-section backgrounds are outside this supported subset and receive import warnings rather than unsupported preservation claims.

Tests: `src/docs-page-color.test.ts`; existing Docs engine/model/layout regressions; `tests/browser-docs-page-color.mjs` (wired to normal browser checks, self-cleaning assigned port 4174). Actual native/DOCX downloads and print PDF are generated under ignored work/browser. Root owns CI/merge/deployment verification.

Independent verification parsed the actual exported background XML and rasterized the actual Chromium print PDF. The sampled printed RGB differed by one blue-channel value through the PDF color pipeline; native metadata and computed CSS retain the exact requested RGB value.
