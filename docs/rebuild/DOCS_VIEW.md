# Docs View: supported session controls

This increment connects seven existing View commands: Ruler, Navigation Pane, Gridlines, Eye Protection Mode, Zoom, 100% and Page Width. It does not declare the remaining View menu complete.

View state belongs to each open document session. Ruler visibility controls the actual horizontal ruler. Navigation Pane controls the existing heading outline. Gridlines draws a 5 mm visual grid behind the page; Eye Protection Mode changes its reading background. These overlays do not modify native HTML or DOCX, and printing removes them.

The Zoom dialog accepts whole percentages from 50–200, supports preset selection, keyboard focus trapping, Escape/cancel and focus restoration. It and the footer slider share one document-specific value. Page Width calculates scale from the real scroll viewport and page dimensions at CSS 96 pixels/inch. It responds to window/pane resizing and page orientation; manual zoom exits fit mode. At the 50% minimum, exceptionally narrow viewports can still require scrolling.

No view command changes document content, marks the file dirty, creates an undo entry, or serializes its view settings into saved files. Open documents retain independent view state; closing/reopening or refreshing restores default view settings while preserving saved content and page geometry. Existing Slides, Sheets and PDF zoom behavior remains separate.

Actual Chromium verification exercises all seven commands, visual/checked state, zoom validation/focus, real fit bounds and resize, geometry editing/history, document isolation, native download and saved reload. Existing compiled regression workflows and release CI remain mandatory. Full View functionality, including read mode, outline/web layouts, nonprinting character markers, multiple-page layouts and window management, remains incomplete.
