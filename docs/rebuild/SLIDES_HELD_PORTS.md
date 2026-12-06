# Existing held Slides work: current-editor port

This batch ports existing prepared sources only: background/themes/gradients `954d7da`, legacy-vector styling `601f024`, **four** layouts `ffbe8da`, Slide Show Setup settings `781abd7`, the thumbnail Layout visibility leaf from `f692650`, and the historical header-source audit `29f06c1`. The Font/Paragraph/Page Setup release `439e91f` and safe overflow repair `ec884e1` are ancestors. Original frozen branches and staged working copies are preserved.

## Genuine supported operations

- Five current-slide template palettes and solid/two-color opaque linear gradients, including native save/history, canvas/thumbnail/playback and editable PPTX fills.
- Four template layouts: Title Slide, Title and Content, Section Header and Blank, including insertion, real geometry/alignment, history, retained native content and editable PPTX. Blank hides template title/body without destroying native text. **Two Content and Comparison remain unavailable.**
- Selected existing legacy vectors, including overlays on imported scenes: native RGB fill/outline, closed-shape No Outline and the existing bounded outline-width control. Named palettes, dashes and shape effects are unavailable.
- Source-backed Slide Show Setup local drafts (Apply disabled) and all six source-confirmed thumbnail Layout labels (disabled). No new playback-settings engine or context layout application is claimed.

## Imported-content protection

Template Design/background/layout commands are unavailable on imported scenes. Planner/model/export guards refuse contradictory imported scene plus template layout/background metadata; no flattening occurs. No Apply to All command is added. Current-slide template edits do not modify an imported neighbor; mixed imported/template PPTX export retains the existing explicit refusal. The original source bytes, imported multiple text boxes, pictures/crops, notes, aspect ratio and scene writer/custom XML remain intact. Vector overlay styling changes only `Slide.shapes`, with independent reader evidence for exact zero outline width and retained imported content.

## Integration and validation

Only the needed small additions were applied to modern main/model/writer/rendering; no old main/model/export/workflow file was copied wholesale. An existing imported-wrapper/SVG class collision is corrected by restricting the pointer-disabled shape CSS to the SVG, restoring actual imported-vector clicking without changing its drawing. Current imported-aware history/focus, native clipboard stale guards, thumbnail duplicate/native-shortcut/selection cleanup, clean File-only import details, shared dialog guards and Docs/Sheets/PDF/file behavior are preserved. Held weight/blank focus adaptations use the current postcommit focus request; the earlier broad working-tree adaptations are superseded by this port.

Production build, all 337 source tests, five-theme/solid, gradient, shape style, four-layout and imported refusal/overlay browser cases pass. Current full Slides font/history/native/PPTX and genuine clipboard regressions pass; Slide Show Setup traverses three widths with no saved-data/history mutations. Independent python-pptx validators cover editable palettes, gradient stops/angle, shape fill/outline/zero-width, four template layouts, and the imported styled overlay with original text/cropped image/notes. Existing duplicate regression now expects the restored Layout entry at menu End while retaining actual native Undo/Cut/Paste and selection checks.

Evidence is local until root CI/publication/live verification. The command matrix records limited working scopes separately from visibility and deferred processing; no complete WPS parity is claimed. No paid services, AI processing or new preset inventories were introduced. Older dirty shared renderer/CSS copies were testing dependencies, superseded by the current guarded renderer; they are preserved, not reimported. No independent new functionality remains in the older style/layout port attempt beyond the frozen engines and focus adaptations accounted for here.
