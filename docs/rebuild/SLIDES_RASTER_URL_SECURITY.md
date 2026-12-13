# Slides raster URL boundary hardening

Based on `e7fcb4d`, isolated from the pending local Picture insertion work. PR #520 CodeQL check `151022930862` reports “DOM text reinterpreted as HTML” at `ImportedSlideScene.tsx` line 29 columns 1230–1240: the direct `object.src` image URL expression. The check annotation reports three flows but does not expose their paths; the integration token could not access the code-scanning alerts API, and no SARIF workflow artifact was available. No specific upstream flow is asserted without that evidence.

Slides text already enters Tiptap as structured ProseMirror JSON, including plain text converted by `plainSlideRich`; update/rollback also use JSON. This fix does not HTML-escape stored text or change text interpretation. The persisted scene raster validator already limits formats to PNG/JPEG/GIF/WebP base64, checks magic/dimensions and bounds encoded/decoded sizes. Those guards and Office source bytes remain unchanged.

`PptxRasterImage` now accepts a persisted data URI solely as input to `createPptxRasterObjectUrl`. That helper rechecks the existing raster validator, selects one of four literal MIME types, decodes the bounded raster bytes and creates a Blob URL. The DOM image receives only that generated URL. A layout effect owns URL creation/revocation, preserving the resource for a stable source and revoking it on source replacement or unmount. An invalid replacement clears the DOM URL rather than retaining the previous image. Model URLs never pass directly into the image URL attribute. No scanner suppression or alert dismissal is used.

## Local checks

```
node --experimental-strip-types --test ui-rebuild/tests/slides-raster-security.test.mjs ui-rebuild/tests/slides-pptx-import.test.mjs ui-rebuild/tests/slides-text-boxes-model.test.mjs ui-rebuild/tests/slides-text-boxes-menu.test.mjs
python ui-rebuild/tests/validate-slides-raster-security.py
ui-rebuild/node_modules/.bin/tsc -b ui-rebuild
```

The 15 focused/regression tests passed, as did typecheck. Tests verify rejection of markup/HTML/SVG/JavaScript and mismatched raster MIME, exact bytes and fixed MIME for real PNG/JPEG/GIF/WebP fixtures, resource stability/cleanup, native/imported malicious-looking literal and already escaped text through editor updates, native JSON save/fresh editor reopening and actual PPTX generation/parsing. The independent `python-pptx` reader verifies all eight PPTX literal-text cases, geometry, notes, native fixed text and imported image-byte equality. Tests use inert text and static readers; no payload execution is attempted.

Artifact/input paths resolve relative to the test scripts and reader. Full build/browser checks remain coordinated by the root integrator. Normal CodeQL and mandatory CI must pass before release; local tests do not establish scanner clearance or live publication.
