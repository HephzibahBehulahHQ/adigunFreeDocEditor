# Chromium verification

Run `npm run build --prefix ui-rebuild` followed by `npm run test:browser --prefix ui-rebuild`. The check uses the installed Chromium or Google Chrome executable; set `BROWSER_EXECUTABLE_PATH` if it is elsewhere. Playwright Core is pinned as a development dependency and does not download a browser.

The default check starts a local Vite preview on 127.0.0.1:4173 and stops that process afterward. Set `STUDIO_URL` to check a deployed entry instead. Each check starts a fresh browser context with no existing account session. It creates only generic sample content in that context and downloads generated files locally.

The current browser workflow verifies Home Tools navigation; the 56px rail, 210px secondary sidebar and 300px settings panel; actual Studio rendering at 1440×1000 and 1024×768; real Markdown/HTML downloads; mode-conversion undo; editable rich Docs handoff/save; and source preservation when returning to the tool tab. It fails on page JavaScript errors. Screenshots, downloaded files and a JSON report are written under `ui-rebuild/work/browser/`.

This is browser interaction and geometry evidence. It does not establish exact WPS pixel parity, accessibility conformance, cross-browser compatibility or completion of all tools. Those acceptance checks remain open in the requirement ledger.

The batch workflow additionally checks actual PNG browser decoding, naming rules, mixed-format cleanup refusal, genuine ZIP/PNG downloads with independent chunk/ZIP inspection, CSV handoff to Sheets and tab-state restoration at 1440px/1024px. `METADATA_URL` selects a deployed entry for this workflow. Live-site browser navigation in the current Cloud environment encountered `ERR_CERT_AUTHORITY_INVALID`; TLS verification was not disabled. HTTPS release/asset delivery verification uses the environment’s configured trusted client.

The PDF workflow uses the unmodified module build, real worker and local decoders. It checks painted canvas pixels, real page thumbnails, the 200px drawer and toggle, paging/zoom/view rotation across tabs, exact original PDF and native downloads/reopening, genuine blank creation and invalid-input refusal. `PDF_URL` selects a deployed entry. JSDOM remains a logical-control harness only; its built-entry loader supplies the module URL expression and does not establish worker/canvas correctness.

The PDF Tools workflow checks actual merge/split/extract input previews, arrow and drag ordering, PDF output and ZIP files, PDF editor handoff and Page-menu source snapshots, Recent/upload refusal, per-tab settings/results and close/reset guards. FileReader cancellation uses a controlled stalled reader for determinism; ordinary uploads/downloads/processing use real browser APIs. Independent pypdf validates actual downloads. `PDF_TOOLS_URL` selects a deployed entry.

The Codes workflow decodes actual QR and linear barcode PNG downloads and browser-rasterized SVG downloads, checks editable modes/colors/center mark, valid/refused file input, existing/new Docs insertion with undo/redo/native reload, real DOCX PNG embedding and close/reset/state behavior. Encoded links are checked not to be fetched. `CODES_URL` selects a deployed entry. Independent Office and image readers verify the downloaded DOCX media.

Sheets ledger browser coverage: `node tests/browser-sheets.mjs` verifies genuine arithmetic editing/recalculation, undo/redo, raw-formula CSV, native download/upload/reload and visible errors at 1440/1024. It does not claim complete Excel function or WPS visual parity.

Logical DOM harness module compatibility: `built-entry.mjs` supplies import.meta.url and omits only a terminal named-export binding list introduced by Vite shared lazy chunks. It retains executable statements and does not emulate dynamic imports. The mandatory actual Chromium suite runs the unmodified production build, including genuine PPTX lazy-loading/downloads; logical checks alone do not verify module behavior.

Slides playback: `browser-slides.mjs` verifies Home/Slide Show/footer start positions, F5/Shift+F5, bounded navigation, disabled boundary buttons, focus trap/return, Escape and button exit, 16:9 viewport geometry/screenshots at 1440/1024 and native source preservation after playback. Artifacts include `slides-playback-desktop.png`, `slides-playback-1024.png` and `slides-playback-native.json`. This is a browser-viewport text/notes profile, not native multi-monitor or complete WPS parity.

Empty creation/history: `browser-slides.mjs` verifies CSS prompts are absent from actual saved slide text, native reopening and empty/edited PPTX output, theme inheritance and insertion after selection, physical keyboard typing, structural/text undo-redo, keyboard shortcuts, dirty comparison, isolation and close cleanup. `validate-pptx.py` independently checks both browser-exported deck fixtures. Artifacts include `slides-blank-empty.png`, `slides-insert-dark.png`, native JSON and real PPTX files.
