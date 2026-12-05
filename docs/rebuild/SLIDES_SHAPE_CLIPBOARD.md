# Editable vector clipboard

The existing Slides Home Copy, Cut and split Paste controls now operate on a selected supported vector. Copy writes actual shape data to the browser's system clipboard. Cut removes its source only after the platform write succeeds. Paste validates the supported Adigun JSON payload, assigns fresh identifiers, offsets the objects within slide bounds, retains their styling and layer order, and records one undoable edit. Ordinary text fields keep their native keyboard clipboard behavior.

Ctrl/Cmd+C, X and V operate on focused shapes. The slide canvas is keyboard focusable and accepts Paste on an empty slide. The shape properties panel continues to edit the resulting vectors. Native Save/Open and PPTX export preserve them as separate editable objects.

Clipboard reads/writes may complete asynchronously. Document, slide, selected-object or content changes, including switching away and back, invalidate a pending operation. Failed writes leave the source and undo history intact. Clipboard requests are serialized and control availability reflects pending work. Paste dropdown choices remain inspectable; unsupported rich paste variants are still marked unavailable.

Supported scope: one selected vector for Copy/Cut; validated payloads may contain multiple supported vectors, with the first pasted vector selected. Payload limit is 64 KiB and each slide retains its existing 100-shape limit. Full desktop Office clipboard interoperability, arbitrary image/text-box clipboard formats and multi-selection UI are not implemented. This is explicit Adigun vector JSON, not a claim to read proprietary WPS clipboard data.

Local validation: four engine tests; real Chromium system clipboard checks for Copy/Paste, focused-shape Cut, native selected-text copying and Paste on an empty canvas; separately labeled rejecting-write and deferred-read mock tests for failure/stale safety; undo/redo and native reopening; genuine PPTX downloads checked with DrawingML parsing and independent python-pptx for object identity, geometry, fill, outline and line width. Existing Slides editing/playback/vector and complete menu-inventory tests, ribbon geometry, and regression results are retained in ignored work logs.

AI work and additional standalone Tools remain paused. This increment depends on pending core-editor changes and is not merged or live while free GitHub publication remains blocked. No paid runners or billing settings are changed. Full WPS parity remains unfinished.

Review found and corrected focus loss after a successful keyboard Cut. The actual Chromium workflow now verifies Cut → restored canvas focus → immediate Paste, followed by undoing both edits to restore the original pair. The final clipboard report records nine checks and zero runtime errors. Failure and stale-response transport mocks are explicitly distinguished from real system-clipboard evidence.

Reproduce the focused checks after a coordinated build: `node tests/browser-slides-clipboard.mjs` from `ui-rebuild/`, then run `tests/validate-slides-clipboard.py` with the repository's independent-reader Python environment. These are also included in the existing workflow commands. Keep builds separate from compiled-DOM regression readers so generated files cannot disappear mid-check.
