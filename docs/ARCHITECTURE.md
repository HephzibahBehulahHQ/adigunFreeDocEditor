# Architecture

The frontend is browser-native JavaScript and CSS. `index.html` serves the Overview, Docs Studio and file tools. `sheets.html`, `slides.html`, `pdf.html` and `ai.html` load separate entry modules. The editor tabs and mobile drawer provide same-window navigation.

- **Docs** uses the Tiptap runtime bundled from `src/live-editor-runtime.js`. `app.js` coordinates editing and local persistence. `document-model.js` normalizes saved content and forms the HTML and DOCX export boundary. Browser page layout is approximate.
- **Sheets** separates the grid and ribbon from workbook calculations and XLSX packaging. **Slides** uses `presentation-package.js` for editable PPTX packaging. **PDF** separates rendering, search, annotations, forms, organization, OCR and redaction. A short-lived IndexedDB handoff transfers PDF files from Docs to the PDF workspace.
- **Cloudflare** stages the production asset tree with `scripts/stage-account-preview.mjs`. `cloudflare/index.mjs` serves the assets and routes `/api/account` and `/api/bot`. The account schema is versioned under `supabase/migrations/`. The GitHub Pages workflow packages a separate static build.
- **AI Drafts** previews draft content through a separately configured relay. `scripts/ai-relay.mjs` is a loopback relay that reads `ADIGUN_AI_UPSTREAM`, `ADIGUN_AI_MODEL`, `ADIGUN_AI_PROVIDER_KEY`, `ADIGUN_AI_ACCESS_TOKEN` and `ADIGUN_AI_ORIGIN` from its environment.
