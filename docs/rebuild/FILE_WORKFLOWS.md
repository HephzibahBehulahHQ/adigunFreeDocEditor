# Real file workflows — incremental implementation

Owner priority: real laptop/cloud open and save across Docs, Sheets, Slides and PDF, before more menu scaffolding. This document records tested subsets, not full Office parity.

## First increment: PowerPoint and laptop download chooser

- Shared Home/File Open accepts actual `.pptx`, parses bounded OOXML into ordered editable scenes, and activates the normal Slides tab. Multiple textboxes, supported vectors, embedded raster images, geometry, aspect ratio, crop, background and notes survive the supported conversion.
- Native project download/reopen includes scene data, compatibility notes and original source bytes. `Download original PowerPoint` is explicitly separate from edited PPTX export.
- Imported object properties change position/size/rotation, text styles, supported shape colors/outlines and image alt text; delete operates on the scene. Real Tiptap textbox editing uses the existing formatting/history system.
- Imported-scene exports use their actual dimensions and object order, not the two-slot template. Explicit paragraph XML avoids the writer introducing a newline between mixed-font runs; crop data is retained. Independent python-pptx/Pillow validate actual browser downloads.
- Shared File > Save to laptop offers the implemented module format and editable native project. Existing browser Save and native Save As remain available.
- The shared async opening handler refuses superseded operations and invalid input without replacing the open project. Office/parser limits apply. PowerPoint accepts macro-free `.pptx` up to16MiB/200slides; legacy binary `.ppt` is not implemented.

Evidence: `tests/browser-pptx-open.mjs`, `tests/validate-pptx-open.py`, `tests/browser-local-file-save.mjs`, independently authored `tests/fixtures/independent-import.pptx`, scene/parser/source/history/export tests. Reports/screenshots are generated under `ui-rebuild/work/browser/` and CI artifacts. Local tests are not deployment verification.

## Remaining increments

- Docs: DOCX text/table/style and embedded PNG open/edit/export roundtrips pass, including images inside tables. Native projects retain original source bytes; a separately named original download is byte-identical. Other images/layout features remain outside the editable conversion with compatibility notes.
- Sheets: real bounded XLSX open/edit/save/native reopen now supports up to16 worksheets within A1–Z100 per sheet, explicit cell types, direct supported formatting, retained number-format codes, actual worksheet tabs and typed undo/recalculation. Original source bytes remain separately downloadable. Unsupported loss-bearing structures (including merges, drawings, borders and advanced formatting) are refused. Bulk move/clipboard/clear operations are guarded for typed imported workbooks until they preserve all type metadata; individual cell edits and supported direct formatting work. Legacy untyped project export refuses ambiguous numeric text/formula combinations rather than changing calculations.
- PDF: existing binary opening, modified-source download and native persistence remain working; the download chooser exposes the current PDF bytes.
- Google Drive: a real OAuth/Picker/download/upload implementation and Home/File menus are integrated. Saving prepares an actual selected module binary or editable native JSON and requires a separate explicit new-file confirmation. Website configuration/refusal UI and mock HTTP contracts pass; authentic Google account consent/upload remain unverified. Adigun account authentication does not grant Google Drive access. Operator Google client configuration and real user consent are required; no cloud success is simulated.
- Free synced-folder access uses Apache-2.0 `browser-fs-access` for files exposed by an installed Google Drive/Dropbox/OneDrive/other sync client or OS provider. Native write success requires the browser write and close to finish; fallback reports only a download request. The provider client performs any cloud synchronization independently. Direct Dropbox/OneDrive/Terabox account integrations and legacy binary DOC/XLS/PPT parsers remain unimplemented.

Keep the global goal active. Full Office fidelity, arbitrary feature preservation, all format support and cloud end-to-end operation are not established by this delivery.

## Typed workbook evidence

`browser-xlsx-open.mjs` uses an independently authored XlsxWriter input, then real laptop chooser/edit/typed undo/cross-sheet calculation/native reopen/original and edited binary downloads. `independent/sheets_xlsx_reader.py` and `validate-xlsx-open.py` independently inspect the actual browser downloads with openpyxl; cached results are invalidated after changes, never invented. Source/parser/history tests include text-formatted numeric edits, literal formula-looking strings and escaped OOXML sequences. Legacy DOC/XLS/PPT are visible in the picker with an explicit conversion instruction; parsing those binary formats is still unsupported.
