# Shared grouped-gallery support

This isolated port of frozen `26a6310` and the navigation repair from `8ea6612` adds renderer support only. No product catalog choices, AI processing, formatting engine or file parser are introduced. The source-confirmed Circle glyph for the PDF Radio Button control is registered; no PDF fields are inserted by this patch. Current public tooltip sanitization and the successful-table-insertion focus handoff remain intact.

## Contract

- `OfficeRibbonItem.headingBefore?: string` places a full-width category caption before a command. The caption is not a command, tab stop or extra submenu.
- `OfficeRibbonItem.menuColumns?: number` on the owner enables a gallery of one to eight columns.
- `renderMenuItem?(item)` supplies a visual body inside the existing command button. Its stable ID, accessible label, selection state and real/disabled dispatch behavior remain owned by the shared renderer. Do not return an interactive button inside this body.
- `data-ribbon-menu` identifies the owner for module-specific gallery styling. All command buttons remain direct menu children.
- Up/Down preserve the nearest visual column across category boundaries and incomplete rows, skip disabled targets and wrap. Left/Right move between entries; Home/End reach the first/last enabled command. Escape preserves the existing trigger restoration.

Unsupported actions keep their existing clean feature panels and disabled Apply. The renderer never reports processing success for those commands.

## Evidence and limits

The regression fixture uses the 20 source-backed Icon Sets entries and four headings already documented in frozen Sheets batch `1907b95`. Its category layout is based on the [official WPS screenshot](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/28/e59f8ca8b13d42dfa55231dcc8ca563e.png). The fixture is a test-only consumer: it does not register new product commands and its text bodies do not claim to reproduce native icon artwork. Module agents must supply verified artwork/choices separately. Source-unknown galleries, contextual categories, arbitrary native window ordering and complete WPS visual parity remain open gaps.

`tests/browser-ribbon-galleries.mjs` serves the actual TSX renderer in an isolated Vite fixture, checks 20 labelled command buttons/four non-command headings, bounds, odd-category navigation, ordinary grid movement, wrap, Escape restoration, clean disabled Apply and unchanged fixture content at 2027/1440/1024. The test owns and closes its browser/server on port4185. Pure navigation tests cover incomplete rows/disabled cells/invalid metadata; React tests cover shared dialog keyboard isolation. Existing genuine Docs Table browser tests remain separate regressions, including immediate typing and isolated Undo/Redo.
