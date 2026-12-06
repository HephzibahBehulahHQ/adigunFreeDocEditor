# Existing frozen Docs settings integration

This combined candidate starts at `403e137f30cbbe7e33165486756d8fb4f55d7425` and contains the existing Review/Columns candidate `1be4329a38654760dd9df031ca2dc42214154b2b` plus additive ports of these previously frozen, unique UI batches:

| Frozen batch | Integrated scope | Evidence and limits |
| --- | --- | --- |
| `1ffc3502495146b10e326ac4e33d352bb9818e48` | Existing Font/Paragraph routes: Font, Character Spacing, Indents and Spacing, Line and Page Breaks; local drafts and existing selection family/size/color seeding | `DOCS_FONT_PARAGRAPH_FIELDS.md`; source-unknown preset inventories remain editable fields, not fabricated complete lists |
| `85f11abc90740cd6730178a4a106d0008c473167` | Source-confirmed Footnote and Endnote corner launcher and independent local note-settings drafts | `DOCS_FOOTNOTE_SETTINGS.md`; numbering examples/positions are a documented subset, no annotation engine |
| `ed27e93cb1d20fad8f24661caced32ad5dcf2508` | Existing Captions route: caption fields, local label management and numbering subpanels | `DOCS_CAPTION_SETTINGS.md`; no caption counter, field, object attachment or export; native child-window geometry is not reproduced |

All unsupported document-processing/default/enforcement actions remain disabled. Local settings do not dispatch document mutations or report successful processing. AI stays paused. Existing Table picker editing-focus handoff, picture busy guard, current shared native keyboard guard, File flows, original Office source retention and account code remain unchanged. No shared ribbon renderer, model, main application or processing-engine source is changed by this candidate.

The runtime catalog remains 316 known command placements, retaining the original 276 baseline. Footnote and Endnote adds one corner launcher beyond the three existing Home launchers. Counts describe visible routes, not complete WPS parity or completed engines.

## Verification scope

The three frozen settings browser suites are rerun on this combined source at 2027/1440/1024, covering their actual fields, keyboard tabs/radios/subpanels, draft cancellation/reset, Close/Escape/focus, no overflow, clean copy, and unchanged structured content/HTML/selection/dirty/history counts. The existing typed-Docs Review/Columns regression additionally covers Font, Paragraph, Footnote/Endnote and Captions: 21 panel/viewport cases verify native undo/redo/clipboard isolation on settings buttons and ordinary editor Undo/Redo afterwards. Exact ordered menu audit, original-baseline assertions, full hierarchy and visibility regressions remain wired into `test:browser`.

## Preserved unfinished work — not part of this release

`/workspace/adigunFreeDocEditor-docs-next/document-insert` remains untouched. Its uncommitted `docs-document-file.ts` and `docs-document-insert.ts` are unfinished unique insertion WIP without application wiring or a passing release test batch. Its old importer change overlaps the later merged default PNG importer and still uses an obsolete optional insertion API. That WIP is not release-ready, not included and must not be described as published. This combined UI candidate does not complete the entire editor suite or all local work.
