# adigunFreeDocEditor

Browser based document workspace for the Hephzibah Behulah product family. The current foundation provides a responsive editor, browser-local saving, DOCX/TXT/Markdown/HTML import, PDF viewing, and local HTML/Word export.

## Interface direction

The three-panel AdigunFreeDocEditor mockup is the visual target for the public Overview, desktop Studio, and mobile navigation.

- **Overview (`/`).** Use an obsidian background with cyan and violet accents, a two-line hero, both Studio entry buttons, the document-and-budget preview, and four editor cards.
- **Studio (`/#studio`).** Open in the same tab, with **Back to Overview** in the left navigation. Keep the dark toolbar, open document tabs, compact ribbon, bright editable page, and status controls. Group **Editors** and **File tools** in expandable sections and use the same fixed account control across the product.
- **Responsive navigation.** Keep the sidebar beside the editor on wide screens. Use an independently scrolling drawer on phones and short screens so the full list remains reachable. Preserve the menus and tools of Docs, Sheets, Slides, and PDF.
- **Release verification.** Test, merge, and deploy each small change as it is ready. Compare affected layouts with the supplied mockup at desktop and mobile sizes, exercise the affected editor menus and real file workflows, and verify each deployed revision before moving on.

Docs checklists save checked states in the browser and export them as Word checkbox controls. A supported checkbox at the start of a Word paragraph imports as an editable checklist item.

## Run locally

Serve the repository root with any static HTTP server. For example:

```powershell
python -m http.server 4173
```

Build the bundled editor runtime and start the local server:

```powershell
npm ci
npm run build:editor
npm run build:pdf
npm run build:ocr
python scripts/assemble_pdfjs.py
python -m http.server 4173
```

Open `http://localhost:4173`. The DOCX converter is vendored locally; the app does not load it from a CDN.

## Current support

- **AI drafts** previews document and slide drafts and downloads text or editable PowerPoint files after review. It requires a private relay and an explicitly approved prompt.

- Open **PDF** to navigate pages and bookmarks, search and select PDF text, add page markup, and arrange or extract pages. Fill supported AcroForm fields, place text or a visible typed signature, and save a new copy. OCR produces editable English text. Permanent redaction produces a separate flattened, image-only PDF. Signed files and XFA forms require a compatible external application.

- Open **Slides** to edit thumbnails, titles, speaker notes, text boxes, basic shapes, tables, charts, and supported PNG or JPEG pictures. Hide, reorder, and duplicate slides. Undo and redo recent deck edits. PPTX round-trips cover supported slide objects, notes, transitions, and object effects. Print visible slides to save a PDF.

- Open **Sheets** to work with up to 12 sheets, 9,999 rows and 26 columns per sheet. The grid renders the rows near the viewport. Edit ranges with Paste Special, apply styles and validation, calculate cross-sheet references, sort and filter records, refresh PivotTables, and build range-backed bar charts. Freeze the first row and column independently and set each sheet's zoom. Supported styles, validation, conditional rules, charts, print settings, frozen panes, and zoom round-trip through XLSX. Preview CSV columns before importing. CSV exports contain calculated values from one sheet. Supported PivotTables with current results and valid source headers round-trip through XLSX. When a summary cannot be exported as a PivotTable, Sheets keeps its displayed values and reports the affected sheet.

- Start from six on-device templates for meeting notes, project briefs, formal letters, status reports, research notes, and resumes, or create a blank document. Template content opens in the editable workspace and stays in this browser.
- Create and edit text with headings, emphasis, lists, alignment, links, tables, local PNG/JPEG/GIF images (up to 8 MB each) and browser spellcheck.
- Export editable documents as `.docx`, preserving supported headings, basic text emphasis, hyperlinks, lists, tables with horizontal and vertical cell spans, PNG/JPEG/GIF images, page size, orientation, preset margins and custom per-side margins. Tracked insertions and deletions export as native OOXML revisions with author/date. Anchored review comments export as native Word comments with author/date/resolved state; advanced Word styling is not preserved.
- Convert local DOCX, TXT, Markdown and HTML files to HTML or DOCX with a sandboxed preview and explicit compatibility warnings. Markdown and HTML source formatting is flattened; PDF remains view-only.
- Import `.docx` as editable semantic content, including supported headings, lists, tables and safe inline raster images. Direct text formatting imports for underline, the fonts and sizes in the Home ribbon, and supported text and highlight colors. Anchored Word comments load into Review when selected text can be matched; unmatched comments are reported. Supported A4/US Letter page size and orientation, preset margins, and custom per-side margins up to 100 mm import when all sections agree. Default section header/footer text and PAGE fields import into Layout; gutters, custom page sizes, mixed setup, first/even-page variants, advanced Word fields and advanced styling may be lost with a warning. Simple paragraph-level tracked insertions and deletions are reviewable when converted text aligns exactly; unaligned or unsupported revisions may be lost. Mammoth converts Word structure to HTML; full Word pagination and styling fidelity are not preserved.
- Save and reopen editable documents in this browser's IndexedDB. Autosave can be switched off; Ctrl+S remains available.
- Set default paper size, orientation and margins for newly created documents in Settings.
- New and migrated documents are stored as versioned, allow-listed JSON trees; HTML and Word export serialize from that model.
- Import TXT, Markdown and HTML as editable text.
- Insert or refresh a contents list from document headings, edit native Word footnotes, and use the document-only print preview to save a PDF.
- View a PDF using the browser's PDF viewer and download the original PDF.
- Export the current editable document as HTML.
- Build a local extractive overview from sentences in the open document. It does not call or imitate an AI model.

Browser-local saving keeps editable Docs, Sheets and Slides on the device. Download PDF copies and exported office files to retain them outside the current workspace. Format support varies by operation.

## Adigun BOT

The floating Adigun BOT sends only chat messages a user types and explicitly consents to submit. Its request goes to the product's same-origin `/api/bot` Worker route; no relay URL or provider credential is entered or stored in the browser. The Worker rejects oversized or cross-origin requests, applies the product rate limit, and cannot access open documents, local files, account data, or saved work. It does not edit documents or issue file actions.

The Worker AI and `BOT_LIMITER` bindings are declared in `wrangler.toml`. Production account plan, bindings, route deployment, and real model response are not verified here. Cloudflare documents 10,000 free Neurons/day; usage beyond that is chargeable on Workers Paid, so check the account plan and usage before deployment: [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/). No model request or deployment was made for this change.

## Configure the private AI relay

Set the following environment variables before running `npm run start:ai` on your computer. The relay binds to loopback and serves `http://127.0.0.1:8787/draft` by default.

- `ADIGUN_AI_UPSTREAM` is the full chat-completions endpoint for your configured model provider.
- `ADIGUN_AI_MODEL` is the provider’s model identifier.
- `ADIGUN_AI_PROVIDER_KEY` is the provider credential if required. Keep it in the relay environment.
- `ADIGUN_AI_ACCESS_TOKEN` is a separate relay token of at least 20 characters. Enter this token in the browser.
- `ADIGUN_AI_ORIGIN` is the allowed app origin. It defaults to the production site. Set it to your local server origin for local testing.

GitHub Pages serves the browser interface. Start and configure the private relay separately. Open documents and slides are sent only if their text is included in a prompt you approve and submit.

## Compatibility gaps

Sheets supports up to 32 non-overlapping native tables with unique text headers per worksheet. Structured table formulas, table totals rows, and spreadsheet pictures are outside the current implementation. Other compatibility gaps include legacy Word `.doc` files, advanced Word page and image layout, and PowerPoint slide masters and embedded audio/video. PDF supports adding text, markup, and visible signatures. Editing existing PDF text or images in place, certificate signing, and password protection are outside the current implementation. Redaction exports a flattened copy.

## Product references

- [Brand integration record](docs/BRAND_INTEGRATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Feature matrix](docs/FEATURE_MATRIX.md)
- [Security and privacy](docs/SECURITY_AND_PRIVACY.md)
- [Master product development prompt](adigunFreeDocEditor%20%E2%80%94%20Master%20Product%20Development%20Prompt.md)

