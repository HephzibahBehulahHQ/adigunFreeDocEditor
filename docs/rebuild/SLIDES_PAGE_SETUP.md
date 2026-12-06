# Slides Page Setup settings

This separate visibility batch adds Design → Page Setup and Slide Size → Custom Size. The two existing owner-specified Slide Size choices remain. Each route opens a normal settings panel with local draft fields and disabled Apply. No document resize, slide-number change, paper printing or fake persistence is performed. The Font/Paragraph batch and all scene/model/history/file/thumbnail logic remain separate and unchanged.

## Authoritative reference

- [WPS Academy: How to set the slide size in WPS Presentation](https://www.wps.com/academy/how-to-set-the-slide-size-in-wps-presentation/1861473/).
- [Official demonstration image](https://res-academy.cache.wpscdn.com/images/d4795edccffc8f612fc9b209d70815d5.gif), particularly frame 5, confirms the standalone Design Page Setup route, **cm** units, slide width/height/numbering, paper size A4 with width 21 cm / height 29.7 cm, and separate Portrait/Landscape groups for Slides and Notes, handouts and outline. The panel groups follow this reference.

The full paper preset inventory is not shown in that source. Only confirmed A4 is displayed in a disabled Paper size selector; no additional presets are invented. The physical size draft fields for slides start empty rather than claiming to reflect the selected presentation. The historical source has not established exact current-version native dialog chrome or complete print-paper behavior. This is a source-backed visibility increment, not a claim of full WPS parity or connected geometry processing.

## Verification

- Catalog tests validate both routes, the three size choices, cm units, orientation choices and unique command IDs; all 11 existing tabs remain.
- Actual Chromium traverses all four routes at 2027, 1440 and 1024 widths, checks fields/radio keyboard behavior, disabled operations, viewport bounds, screenshots and close/focus restoration.
- Settings inspection leaves canvas dimensions, saved slides and history unchanged. Actual imported PowerPoint text typing is preserved through shared-dialog native Undo/Redo/Cut/Paste guards; draft number-input native undo remains available. Focus trapping and native saved project equality retain imported scenes, source bytes, notes and geometry.
- Evidence: `ui-rebuild/work/browser/slides-page-setup/`; tests: `src/slides-page-setup-reference.test.ts`, existing catalog tests and `tests/browser-slides-page-setup.mjs`.
