# PDF interface audit — all tabs and known submenus

This profile checks the actual built PDF interface against the owner's supplied command structure. It is **not evidence of an exact native WPS PDF pixel match** or of every visible command functioning.

## Authoritative references and unresolved details

- `specifications/workspaces.txt`: shared title/header structure and Module 4 PDF tabs, groups, controls, submenu choices, canvas and status requirements.
- `specifications/home.txt`: compact shared chrome and PDF toolbar description.
- Owner-approved additions: Fill & Sign and Premium, retaining the original eight tabs' relative order and Adigun branding.
- Official PDF ribbon guide linked in `WPS_REFERENCE_SOURCES.md`: native versions use a different tab order, including Start and Fill & Sign. This does not silently replace the owner's requested order.

No matching native WPS PDF screenshots were supplied in the chat/repository reference assets. The owner's screenshots cover Docs and Slides. Native PDF icon artwork, exact spacing, typography, complete unspecified Tools/Premium submenu contents and responsive collapse behavior therefore remain unverified. Existing own-brand Lucide assets are retained.

The actual shared title/header rows measure **40/40 px**; older prompts specify 36/34 px (or 32 px for the compact menu row). The PDF ribbon measures **98 px**, versus 68 px in the compact prompt; the detailed PDF specification does not give a ribbon-body height. These conflicting/version-dependent details are recorded rather than resolved by inventing a native PDF screenshot or changing shared chrome arbitrarily.

## Executable profile

`ui-rebuild/tests/browser-pdf-interface.mjs` runs Chromium at **2027, 1440 and 1024 px**, with height 1000 px. It covers:

- All **10 top tabs** at each width, preserving catalog order and labels.
- All **10 known submenu parents** at each width, with their **27 child placements** present.
- Header/ribbon geometry, whole-page overflow, group boundaries, caption/label boundaries and declared icon size.
- Popup placement within the viewport, keyboard ownership, Escape dismissal and restoration of trigger focus, including menus whose children are unavailable.
- Real PDF zoom/ribbon/status-slider consistency below 50%, lower/upper bounds, and absence of PDF-byte, dirty-state or undo/redo mutations from view changes.

The PDF catalog remains **10 tabs / 23 groups / 80 root controls / 107 placements including submenu items**. Catalog visibility is separate from functional status in `PDF_COMMAND_STATUS.json`.

At 2027 px the complete Home ribbon fits. At 1440/1024 px Home uses horizontal scrolling inside the ribbon, without expanding the whole document. This is measured contained overflow, not a claim that every Home control is simultaneously visible or that native WPS responsive collapse behavior has been matched.

## Confirmed defects addressed

The before profile recorded **18 icon failures**: six placements repeated at three widths. The catalog explicitly requested these glyphs, but the renderer returned generic sliders:

| Placement | Requested glyph |
| --- | --- |
| Comment / Freehand Draw (Ink) | Pen |
| Protect / Signature / Draw Signature | Pen |
| Tools / Next Page | ChevronRight |
| Fill & Sign / Cross Mark | X |
| Fill & Sign / Signature / Draw Signature | Pen |
| Premium / Image to Text | ScanText |

Registering the four existing Lucide glyphs fixes these six placements. No unavailable drawing/signature/OCR engine is enabled by an icon correction.

A separate real control mismatch was found: the PDF viewer/ribbon already supported **25–200%**, while the shared status slider and Minus control imposed a 50% minimum. At 40%, the slider showed 50 and Minus increased zoom to 50. `pdf-view-profile.ts` now supplies the same existing PDF bounds to the ribbon, renderer validation, status slider and button clamping. Other modules retain their existing 50–200% bounds. No new view engine or file format is introduced.

## Evidence and limits

Actual captures and measured reports are under `ui-rebuild/work/browser/pdf-interface/` (ignored runtime evidence). The before result is retained as `report-before-icon-fix.json`; the current strict profile writes `report.json`. The executable test is included in `test:browser`, so both existing CI/deployment workflows run it.

The final post-fix strict profile passed: **30 tab captures, 30 menu captures, zero icon/geometry/focus failures and zero browser errors**. Below-50% status/ribbon/slider/Minus/Plus checks passed at all three widths, including actual rendered-page scale, unchanged source bytes, unchanged dirty state and no undo/redo entries. The targeted PDF/lifecycle suite passed **34 tests**, and the production build passed. Existing selected-text markup (plus independent pypdf), text selection/copy across all right-angle rotations and the 107-placement ribbon/page-tool browser regressions also passed.

Root coordinates integration, CI, merge, deployment and independent live verification. This is local evidence; no production delivery is claimed.

Known broader requirements remain open: native PDF pixel comparison, complete unspecified menus, the richer bookmarks/annotations/search navigation rail, continuous/two-page layouts, remaining status/view controls and the processing engines marked unavailable in the command matrix. No placeholder or catalog count is treated as completed functionality.
