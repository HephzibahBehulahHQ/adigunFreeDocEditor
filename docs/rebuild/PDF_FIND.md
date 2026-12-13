# PDF document Find — bounded integration candidate

Owner authority: specifications/workspaces.txt Module 4 §3, navigation rail Search. This increment searches extractable PDF.js strings in document order. It does not implement OCR, regular expressions, replacement, continuous view, or full WPS parity.

## Integration

Root alone wires `PdfSourceViewer` in `main.tsx` with dedicated `findAccessKey={String(pdfFindEpoch)}` and `canFind={()=>canUseCoreSettings(doc.id,'pdf')&&!pdfBusyRef.current.has(doc.id)}`. The dedicated monotonic Find epoch must include active document ID, exact PDF source, account status/deadline, blocked and PDF busy state, and exclude page/zoom/rotation. Broad `settingsEpoch` includes FileDoc identity and changes during Find’s own page navigation, so it would incorrectly clear results. Both bindings are mandatory: absent bindings refuse Search. No production account acceptance is claimed before this integration. Root owns package/browser-runner registration and publishing.

Search creates no binary, history, dirty, account or mutation-busy changes. Result navigation uses the preexisting `onView({page})` viewing path. This path updates page metadata; root must verify no dirty/history/save side effects. It leaves annotation callbacks untouched. A unique generation plus latest source object, PDF proxy owner, document ID, query, access key, blocked flag and allowed callback refuses stale async completions after every await and before navigation. Source/access/block changes clear search state. Closing and query changes cancel pending publication. Extraction proceeds sequentially using the existing viewer proxy.

Case-insensitive literal matching uses lowercase text with offsets mapped to original UTF-16 positions, including Unicode lowercase expansion. Adjacent text runs join directly; PDF.js end-of-line markers become newlines. Matching spans adjacent runs on one page, never pages. Snippets are React text. No arbitrary HTML is inserted. Search results are nonoverlapping and retain PDF.js extraction order, which can differ from visual reading order. The currently rendered text layer paints temporary pointer-transparent range rectangles; page/zoom/rotation renderer identity controls layer recreation. Existing select/copy and annotations remain separate.

Limits: inherited 8 MiB / 200 pages; query 256 UTF-16 units; 2 million total extracted units; 30,000 content items/page; first 1,000 results. Over-limit extraction fails explicitly. Capped results say first 1,000. A document with no extractable text says scanned pages require OCR; other results disclose that only extractable text was searched. Empty query and Clear remove results/highlights.

## Evidence and remaining gates

Pure tests cover adjacent runs, page/EOL boundaries, literal metacharacters, Unicode offsets, empty/scanned text, query/run/text/result limits and navigation wrapping. TypeScript check is required. No browser/build/live claim is made by this module handoff.

Candidate root commands after integration and normal build:

- `node tests/browser-pdf-find.mjs` with `PDF_URL` pointing to the integrated preview. Generates a real three-page fixture, checks results/navigation/highlights/literal symbols/clean status and exact saved PDF bytes.
- `python3 tests/validate-pdf-find.py` with pypdf installed independently: byte identity plus text, streams and annotation invariants.
- Existing PDF selection, markup, note move, history and account browser regressions.

Root must additionally exercise delayed getPage/getTextContent across source replacement, undo/redo, new query, tab switch/close, modal/account expiry and conflicting PDF operations; all must refuse stale publication/navigation. Check 25–200% zoom and all rotations, geometric highlight alignment, image-only/mixed files, adjacent-run fixture result, keyboard Escape/Enter/Shift+Enter, focus retention, capped results, undo/redo availability and unchanged history cursor. The provided full-app browser candidate is an initial test, not coverage of these outstanding cases. Search never invokes OCR or claims scanned text was searched.

Root integration uses a dedicated source/account/busy access epoch, excluding page, zoom and rotation. Immediate access also checks authoritative history source bytes and the account deadline. Search is disabled until the current source proxy is ready.
