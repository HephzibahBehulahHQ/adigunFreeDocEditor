# PDF ribbon inventory and bounded page-edit increment

This inventory records **visibility separately from functionality**. A visible command with an unavailable engine does not pass the owner's functioning-feature acceptance gate. Full WPS parity remains open.

## Reference precedence

- Owner's [workspaces specification](specifications/workspaces.txt), Module 4, defines the original eight ordered tabs and their enumerated commands; [home specification](specifications/home.txt) adds viewer controls.
- The [official WPS PDF ribbon guide](https://help.wps.com/c/wps-pdf-quick-start/2080534340240166914-guide-to-using-ribbon-feature-in-wps-pdf) was fetched and reviewed on 2026-12-05. It describes native tabs Start, Edit, Page, Comment, Tools, Fill & Sign, Protect, Convert and WPS AI, but does not enumerate every Tools submenu. This differs from the owner's original order; the original owner-defined tabs are retained.
- The owner subsequently requested **Fill & Sign** with text/check/cross/date/initials/signature categories and **Premium** as a shared-suite addition based on the Docs screenshots. Premium is an explicit product addition; its PDF layout is not independently verified against a matching native PDF reference. No subscription plans or entitlements are invented.
- The product surface is branded **Adigun AI**. Tools retains genuine existing file, page-tool and navigation entry points; its complete native-platform submenu parity is unresolved.

## Counted command hierarchy

Source: `ui-rebuild/src/pdf-ribbon-catalog.ts`. The corresponding catalog test checks each original specified command and nested color/shape/stamp/signature choice. Placement counts include repeated commands on different tabs and menu-parent triggers; they are not counts of distinct working capabilities.

| Tab, in application order | Groups | Root controls | All placements including nested entries |
| --- | ---: | ---: | ---: |
| Home | 5 | 23 | 27 |
| Comment | 3 | 9 | 23 |
| Edit | 2 | 8 | 10 |
| Page | 2 | 7 | 11 |
| Protect | 1 | 3 | 5 |
| Convert | 2 | 4 | 7 |
| Tools | 3 | 10 | 10 |
| Fill & Sign | 3 | 7 | 9 |
| Premium | 2 | 7 | 9 |
| Adigun AI | 1 | 3 | 3 |
| **Total** | **24** | **81** | **114** |

Home retains the existing genuine Open PDF/Download Original PDF controls in an additional Source PDF group. Comment exposes Yellow/Green/Pink/Blue highlight choices, Line/Arrow/Rectangle/Oval/Polygon/Cloud/Customize Shape choices and Approved/Confidential/Draft stamps. Page exposes blank insertion and selected-page rotation submenus. Protect and Fill & Sign expose Draw/Type Signature choices. Convert exposes current-page PNG/JPG plus an explicitly unavailable all-pages conversion entry.

## Connected behavior in this increment

`PdfRibbon.tsx` uses the shared `OfficeRibbon` renderer with module-specific groups and command dispatch. The root integration keys it by document ID. Commands use the current document's PDF source and view callbacks; stale asynchronous results after unmount or source replacement are ignored.

- Open/download original or modified genuine PDF bytes; existing merge, split and extract tools receive the current source through the shared tab system.
- Real zoom values, actual size, view rotation, page navigation and thumbnail visibility use existing per-document view state. Single Page reflects the existing single-page renderer; it does not pretend to implement continuous/two-page layouts.
- Fit Width/Fit Page calculate bounded 25–200% zoom from the actual rendered page and available viewport. Hand mode pans the actual scrollable PDF stage with pointer capture and cleanup.
- Screenshot and current-page image export call `canvas.toBlob` on the rendered PDF page and download actual PNG/JPEG bytes. These exports cover the **current rendered page**, not a layout-preserving Office conversion or an all-pages batch conversion.
- Blank insertion, selected-page deletion and selected-page permanent rotation change the actual PDF binary through `pdf-page-edit.ts`, then replace the project source. Native save/open and the existing PDF download operate on those modified bytes. Blank pages are inserted after the selected page, using its unrotated media dimensions; the new blank page has rotation zero. Home rotation changes the view; Page rotation changes the binary.
- Deletion requires explicit confirmation, retains at least one page, and clamps selection after deleting the final page. Insertion selects the new page. This increment has **no PDF edit undo/redo history**.

## Input and output review

The page editor delegates to the existing bounded `readPdf` parser: supported genuine PDF header, at most 8 MiB, 1–200 pages, at most 20,000 parsed objects, finite positive page dimensions no larger than 14,400 points, and encrypted-input rejection. It validates one-based selected-page ranges and allowed 90/180/270-degree increments. Insertion refuses a 201st page. Output is serialized as a genuine PDF, checked against byte limits, and parsed again before attachment; source bytes are not mutated.

These are application limits, not a claim that arbitrary PDFs have been comprehensively security-audited. Parsing happens in the existing client engine. Page reserialization is not certified preservation of digital signatures, complex interactive forms, every annotation/link destination, tagged structure or external application compatibility. This increment does not implement secure redaction, password encryption, signature validity or digital signing.

## Explicit functionality gaps

The complete visible hierarchy preserves these commands without fabricating success: active text selection, annotation/highlight/ink/stamp engines and persistent annotations; content/text/image/link editing; crop/watermark/background/header-footer/page numbering; insertion from another PDF inside the Page submenu; continuous/two-page viewing; form text/check/cross/date/initials/signature placement; secure encryption/redaction; genuine PDF-to-DOCX/XLSX/PPTX conversion and all-pages image export; OCR; configured AI/translation/proofreading. These are disabled with specific engine/service explanations and remain incomplete. Missing support must not be relabeled as context-sensitive completed functionality.

The broader specification also requires a richer navigation rail, bookmarks/annotation/search drawers, overlays, multi-page layout, printing and complete per-command history/round-trip/accessibility/reference verification. Those requirements remain open.

## Verification evidence

Executed on 2026-12-05 without a shared production build or deployment:

```sh
node --experimental-strip-types --test ui-rebuild/src/pdf-page-edit.test.ts ui-rebuild/src/pdf-ribbon-catalog.test.ts
```

**Six tests passed:** binary rotation/insertion/deletion and nonmutation; invalid page/angle/final-page deletion refusals; 200-page insertion boundary and final-page selection clamp; rotated-source media dimensions; malformed/oversized input refusal; original command inventory, tab order, unique per-tab IDs and unavailable-engine truthfulness.

TypeScript `tsc --noEmit` passed against the integrated workspace during this increment. An independent **pypdf** reader parsed separately written source/rotated/inserted/deleted PDFs. It confirmed page counts **3 → 3 → 4 → 3**, stored 90-degree rotation, retained original page text and order, an actual empty inserted page, matching media dimensions, and removal of the selected original page. Local artifacts and reader report: `/tmp/adigun-pdf-page-review/` (ephemeral evidence, not a repository fixture or deployment claim).

`ui-rebuild/tests/browser-pdf-ribbon.mjs` measures the rendered catalog, opens every defined dropdown, checks actual PNG bytes, exercises fit/hand mode, performs insert/rotate/delete, parses a downloaded edited PDF and saves the modified source. **At this handoff this browser script has not yet been executed against the final integrated build.** Root coordinates sequential actual-browser tests, release checks, merge and deployment. No live verification or exact visual WPS match is claimed by this document.

## Source-backed hierarchy visibility increment

The owner now prioritizes inspectable menus/settings before connecting additional engines. Public panels use clean feature names; unavailable Apply operations stay disabled. This is interface visibility, not a claim that the underlying feature works. AI processing stays paused.

- [Official Shapes guide](https://help.wps.com/c/wps-pdf-annotation-protection/2080534320661155842-guide-to-using-shape-annotation-feature-in-wps-pdf?entry=category) and its actual current screenshot confirm seven choices. Preserve the owner's **Oval** label (native screenshot uses **Circle**). Rectangle remains connected to the existing persistent area-annotation engine. Other added shape processing remains unavailable.
- [Official hyperlink guide](https://help.wps.com/c/wps-pdf-editing-collaboration/2080534286859259905-guide-to-using-insert-hyperlink-feature-in-wps-pdf?entry=category) confirms Edit → Link → Add/Edit Link / Remove All Links. The settings panel exposes documented line appearance and four action categories. Only the documented visible-rectangle type is listed; no unverified type choices are invented. Settings do not create or remove PDF links; Apply remains disabled.
- Shared renderer dependency is owned by the Docs agent. This increment opts PDF into inspectable disabled controls; existing working command dispatch is preserved. No new annotation/binary/history engine is integrated.

### Coverage still unresolved

Current native screenshots differ from the original owner prompt in top-tab order and Tool/Tools naming; retain the owner order until reconciled. Native Comment text-box/replace-text/insert-text/attachment/measuring routes, contextual Drawing Tools palettes, Edit Stamp/custom-stamp galleries, Fill Form/Form Edit hierarchies, annotation context menus and status/header details require subsequent source-backed batches. Exact unknown palette values and native premium menus are not fabricated. Shared File → New and header routes are coordinated by the primary agent. The 114 placements measure the current catalog only and do not establish exhaustive native coverage.

### Verification

`pdf-ribbon-catalog.test.ts` checks source-backed ordered shape/link choices and disabled unsupported leaves. `tests/browser-pdf-hierarchy.mjs` traverses both menus and actual appearance/action settings at 2027, 1440 and 1024 pixels, captures screenshots, checks disabled Apply and clean labels, and compares saved PDF bytes plus dirty/undo/redo state before/after inspection. See `ui-rebuild/work/browser/pdf-hierarchy/report.json` after execution.

## Form Editing contextual integration

The source-confirmed Edit Form entry is added to Fill & Sign with no invented public group caption. Permanent inventory is now 10 tabs / 24 internal groups / 81 root controls / 114 placements. Its separate contextual catalog has 11 roots and 31 known placements; unknown font/palette choices are not added. Native Form Editing appears before Adigun AI only for its activated document/source. Exit returns to Fill & Sign. Source replacement and close invalidate context; file data/history is unchanged by inspection. Full native field processing remains unavailable. See PDF_FORM_CONTEXT_COMPONENT.md and PDF_FORM_EDIT_DESIGN.md.
