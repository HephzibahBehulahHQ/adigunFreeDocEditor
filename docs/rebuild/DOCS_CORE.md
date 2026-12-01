# Structured Docs core — bounded implementation increment

## Implemented

The fresh rebuild's Docs canvas now uses pinned TipTap/ProseMirror components, not the old interface or global browser execCommand. The existing document frame/sidebar/ribbon shell is retained.

- A document owns its editor session, selection and undo/redo history. Switching between Docs/Sheets/Slides/PDF/AI tabs does not reparse or reset that session. Changes are written to the native document's HTML field.
- Font family/point sizes, grow/shrink, bold/italic/underline/strike, sub/superscript, text/highlight colour, headings/normal paragraphs, four alignments, simple bullet/number lists, list nesting and paragraph indentation use actual structured commands.
- Heading outline entries derive from the current document and navigate to their real positions. Word count uses document text.
- The 10-column/8-row table grid inserts real editable tables with header cells. Link insertion accepts http/https/mailto/tel and rejects executable schemes. Picture uploads insert supported inline image data (PNG/JPEG/GIF/WebP, 5 MB maximum).
- Page-break nodes persist in native HTML and have a print-break rule. This is not a claim of completed on-screen multi-page pagination.
- New blank Docs contain an empty paragraph instead of an example heading/body. Imported HTML is sanitised before schema parsing. Storage quota/unavailable errors leave changes open and offer native-download recovery rather than reporting a successful save.
- Existing misleading Docs text-box and comment shortcuts now remain explicit unconnected-feature panels; inline text or a PDF-only flag must not masquerade as those document features.

## Evidence

`ui-rebuild/tests/docs-engine.test.mjs`: 14 structured-editor tests for selected formatting, undo/redo, separate retained sessions, real table structure/native roundtrip, safe links, import sanitisation, headings/lists/scripts/alignment/page breaks, indentation/lead style, font-size growth, image data/alt roundtrip, the four specified font families/alignments, genuinely empty document editing, background model updates and native Ctrl+B.

`ui-rebuild/tests/workspace.test.mjs`: runs the built application, opens each module through the shared tab strip, applies Bold through the actual toolbar, checks browser-native save data, switches tabs and confirms session/history identity, uses Undo/Redo, inserts a table through the actual grid (including arrow-key selection and Escape cancellation), simulates a storage-quota failure, checks background changes while another module is active, and reopens the saved document in a separate app instance. The fresh instance retains formatting and table content. Native-import sanitisation checks remain in place.

The DOM harness has no layout engine. Range geometry is stubbed only for selection-command execution; it does not prove pixel positions, browser rendering, print pagination or actual OS file-picker behaviour. No screenshot evidence is claimed.

## Still open

This does not complete the entire Docs module or the global goal. Full dropdown/style-gallery details, rich clipboard variants, native Office-file roundtrips, complete document layout/rulers/pagination, review/revisions, references, floating objects and remaining tools require separate increments. Feature ledger entries distinguish implementation/core tests from visual and live verification. Non-Docs engines remain at their previously recorded scope.

The main bundle now exceeds the default Vite warning threshold due to the structured engine. No warning limit was raised. Splitting editor code is an explicit performance follow-up.
