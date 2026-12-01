# AdigunFreeDocEditor

AdigunFreeDocEditor is a browser-based office suite. The Overview and Studio share `index.html`. Studio opens in the same tab at `/#studio`. The repository ships **5 application pages**, **4 editors**, and **6 built-in Docs templates**. AI Drafts is the fifth application page. The browser HTML under `tests/` is a test fixture.

## Run locally

Use Node.js 22, npm and Python 3. Run these commands from the repository root.

```powershell
npm ci
npm run build:editor
python scripts/assemble_pdfjs.py
npm run build:pdf
npm run build:ocr
npm test
python -m http.server 4173
```

Open `http://localhost:4173/`. The local static server runs the file tools and editors. To test the Worker version, stage the generated assets with `node scripts/stage-account-preview.mjs` and use the Wrangler configuration in `wrangler.toml`.

## Editors and tools

- **Docs** edits and saves documents locally, with formatting, page setup, outline and search, review comments, tracked text revisions, and DOCX and HTML export. The six templates are meeting notes, project brief, formal letter, status report, research notes, and resume.
- **Sheets** supports XLSX and CSV, formulas, range formatting, sorting and filtering, validation, conditional formatting, notes, links, tables, charts and PivotTables. A workbook supports up to 12 sheets, with 9,999 rows and 26 columns per sheet.
- **Slides** edits decks with text, shapes, images, notes, tables, charts, transitions and object animations. Search finds slide text, notes, table cells and chart content. PPTX import and export cover supported objects and effects.
- **PDF** provides navigation, search, markup, form filling, page organization, English OCR and flattened redaction export. Download edited copies to retain them.
- **File tools** include Open, Convert, Merge, Compress and Unzip. Translation availability depends on provider configuration.

See the [feature matrix](docs/FEATURE_MATRIX.md) for format limits and the [privacy notes](docs/SECURITY_AND_PRIVACY.md) for storage and network behavior.

## Deployment

The [live site](https://adigunfreedoceditor.hephzibahbehulah.com/) uses the production Cloudflare Worker configured in `wrangler.toml`. The Cloudflare workflow stages static assets and deploys the Worker for the custom domain. The separate Pages workflow publishes static content. The Worker serves optional email-code accounts and Adigun BOT. AI Drafts uses a separate configured relay. See [architecture](docs/ARCHITECTURE.md) for both deployment paths.

## Fresh office-suite rebuild — active owner goal

The owner-approved React/TypeScript/Vite/Tailwind replacement is developed independently in [ui-rebuild](ui-rebuild/README.md). [AGENTS.md](AGENTS.md) defines mandatory interface/functionality parity and incremental verified delivery. [The active goal](docs/rebuild/GOAL.md) and its itemized checklist remain open until all acceptance gates pass.

The first rebuild increment is published at `/rebuild/` through the existing workflows, while the current production version remains available. It is an explicitly incomplete UI foundation, not a declaration that all Office/PDF/AI engines are finished. `release.json` at that route identifies the deployed source commit.
