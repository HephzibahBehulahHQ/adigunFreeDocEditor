# Docs Font/Paragraph settings fields

Small local-draft interface increment, following the repository-only checklist. Existing frozen batches/checklist remain unchanged. No new formatting engine, persisted style schema, AI, remote service or shared-renderer change is included.

## Verified field organization

Official WPS help images were downloaded into ignored local reference artifacts and visually inspected before implementation:

| View | Official source image | Implemented organization |
| --- | --- | --- |
| Font | [Font dialog screenshot](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/ac9961cd6fcb4c8fbfd7d1ca61b327e9.png) | Latin/Asian and complex-script font fields in source order; style/size columns; All text colors/underline/emphasis; seven Effects choices; Preview; default/effects actions |
| Character Spacing | [Character Spacing screenshot](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/054650c4cd924d09a9c7e44164a79993.png) | Scale; Spacing and By; Position and By; kerning threshold; grid checkbox; Preview |
| Indents and Spacing | [Paragraph screenshot](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/74e8ee341d3e421cbee0c89388798486.png) | General alignment/outline/direction; left/right and special indentation; paragraph/line spacing; grid options; Preview; Tabs action |
| Line and Page Breaks | [Pagination screenshot](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/29/2c4180e57a4947fba96e41388757f901.png) | Pagination; line-break rules; character-spacing options; text alignment; Preview |

Additional explanatory sources: [Font guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742021369024513-wps-docs-font-and-font-size-feature-guide?entry=category), [Character Spacing guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742021855563777-wps-docs-character-spacing-feature-user-guide?entry=category), [Paragraph spacing guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742036485296129-wps-docs-spacing-and-line-spacing-feature-user-guide?entry=category), [Alignment guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742022363074562-wps-docs-alignment-feature-usage-guide?entry=category), [Pagination guide](https://help.wps.com/c/wps-docs-editing-collaboration/2104742023101272065-guide-to-line-break-and-pagination-features-in-wps-docs?entry=category).

## Behavior and deliberate boundaries

- Font and Paragraph have accessible two-tab bodies, with Left/Right/Home/End keyboard interaction. Local values survive switching tabs but are discarded on Cancel, Escape or Close.
- Font family/size/color seed from the existing real selection-format reader. Unknown/mixed or unrepresented script/style values remain blank; they are not guessed from a theme/font provider.
- Source-known enumerations are populated: character spacing/position, paragraph alignment, six line-spacing modes and five text-alignment values. Closed-source font/style/underline/emphasis/outline/special preset lists remain editable draft fields rather than invented complete dropdowns.
- The source screenshot uses cm/ch/line unit labels; the accompanying character-spacing prose describes points. The screenshot labels are retained here. No unit conversion or document application is implemented or claimed.
- Preview demonstrates the local basic font family/size/color/strike draft. It is not a full typography, pagination or character-spacing engine.
- Apply, Set As Default, Text Effects and Tabs processing remain disabled. No public development-status messages are rendered.
- Cancel invokes the existing shared panel's labelled close button; the shared wrapper retains Escape, focus trapping/restoration and editor-shortcut isolation. No shared source/API change was needed.
- The existing shared panel has Apply/Close and a general title shell; the official native dialogs have different footer/title geometry. This is a source-known fields batch, not a claim of complete native-dialog pixel parity. Exact unknown preset imagery/order and further settings subdialogs remain open reference work.

## Actual browser evidence

`tests/browser-docs-text-settings.mjs` exercises both tabs in each dialog at 2027, 1440 and 1024px. It checks draft editing and persistence between tabs, cancellation/reset, field prerequisites, keyboard tabs, Close/Cancel/Escape focus restoration, focus trapping, clean public copy, and unchanged structured document/HTML/selection/dirty state/history counts/undo/redo. It also executes genuine toolbar Bold and Undo after the dialogs close.

Captures and report are saved to ignored `work/browser/docs-{font-settings,character-spacing,paragraph-settings,line-page-breaks}-<width>.png` and `docs-text-settings-report.json`. The test is wired into `test:browser`; reported pass results belong to the frozen commit evidence, not merely this document.
