# Sheets Icon Sets and Data Bars visibility

This bounded current-UI port exposes the photographed Icon Sets gallery (twenty presets plus More Rules) and Data Bars gallery (six gradient fills, six solid fills, plus More Rules). It adds original SVG previews, not copied WPS assets. Icon presets are grouped Directional, Shapes, Indicators and Ratings; bars are grouped Gradient Fill and Solid Fill. Existing five bar IDs remain intact. Stable accessible names remain on the menuitem buttons even though their bodies display miniature previews. Source headings are presentation headings rather than invented submenu commands.

Official screenshot sources, inspected for this port:

- [Icon Sets](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/28/e59f8ca8b13d42dfa55231dcc8ca563e.png)
- [Data Bars](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/28/e0e02e5373604896be312d2f5790d470.png)

The grouped structure/preset ordering follows these references; exact pixel parity, all platform/version differences and the full surrounding Conditional Formatting menu remain unverified. Missing Top/Bottom/Color Scales/rule-management surfaces from that surrounding reference are deliberately not claimed as delivered by this small gallery port. Current ribbon catalogs and engines are preserved rather than replaced with older held versions. Conditional formatting itself is unavailable: choosing a preset opens a normal feature panel with Apply disabled. No rule is saved, no cell styling/value is changed and no success is simulated. There are no public developer-status labels. AI remains paused.

The shared renderer dependency is base8a0f565 (group headings, menuColumns, custom menu bodies and section-aware grid navigation). The existing native disabled contract remains in place during pending clipboard work. No shared renderer, context menu, main/model/history or workbook code is changed by this increment.

Validation: nine catalog/dispatch tests and production build pass. Actual Chromium at2027/1440/1024 verifies group titles, all miniature previews, bounds, Down/Right navigation, odd-section transitions, clean disabled operations, modal Ctrl+Z isolation, dirty state and the previous undo action. Genuine imported XLSX/native-download snapshots before/after gallery inspection are compared for exact workbook/types/formulas/formats and original-source equality; the prior edit remains the next undo. Captures at1024 were visually inspected alongside both official sources. This establishes the declared gallery profile, not whole-WPS completeness. Local reproducible artifacts are ignored under ui-rebuild/work/browser/sheets-galleries/. Root alone performs publishing and live verification.

The existing complete placed-ribbon browser inventory/traversal and its genuine aggregate, clear/undo/redo, fill, find and view assertions also pass. Its302 catalog entries are coverage evidence only. The unchanged compiled clipboard regression passes raw TSV, batch undo/redo, literal text, bounds/shape refusal, field passthrough, denied/delayed cut, stale paste cancellation and range clearing. No full test-suite or live claim is made for this branch.
