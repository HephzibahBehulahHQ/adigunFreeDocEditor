# Local PNG/JPEG Picture insertion candidate

Based on `e7fcb4d` with the root legacy validation, owned raster Blob URL, background preservation and stable text identity fixes carried through `f3ec0a5`. This remains a candidate until coordinated production/account browser checks, normal CI and root integration/live verification pass. AI, Online Pictures, new crop/rotation and advanced arrangement remain outside this increment. The pending Table proposal and broader Slides scope are not completed by this feature.

## Model and file APIs

Native slides optionally store `pictures: PptxSceneImage[]`, remaining native layouts with unchanged fixed fields, vectors, design and notes. Imported slides append to their existing `pptxScene.objects`. Native `freeObjectOrder` is optional; when present it must be an exact bijection over unique native free text/picture IDs. Without it, prior text-only array order remains unchanged. Insertion appends the new object ID; text/picture deletion removes it; duplication deep-copies it. Canvas, thumbnails, slideshow and native PPTX writer consume the same `nativeSlideFreeObjects` helper. Existing back/fixed/front vector layering remains unchanged, followed by ordered free objects.

The loader preserves original PNG/JPEG bytes, validates bounded headers/dimensions and PNG structure/checksums, rejects unverified nonidentity EXIF orientation, verifies real browser decoding, rechecks cancellation/context after each await and closes decoded bitmaps. It never reencodes pictures. Native unsupported crop metadata is refused rather than silently dropped; existing imported crops remain unchanged. Native pictures render through the same lifecycle-owned fixed-MIME Blob URL component as imported images; persisted model URLs never pass directly into DOM URLs.

Existing ceilings remain: 4 MiB per raster, 32 million decoded pixels for the chooser, 12 MiB aggregate encoded images, existing scene/deck/project/export/history limits, 100 native pictures per slide and 200 native free objects. Native picture/order metadata activates the complete native aggregate checks just as text-box metadata does; the legacy early return applies only when none of the three fields is present. The 4 MiB history payload cap can refuse an otherwise valid image insertion; no history/file budgets are widened.

## Chooser and editing lifetime

Only Home/Insert Pictures → This Device is connected. One chooser task captures the latest authoritative history array, monotonic history revision, index, editor identity, selected object/vector and dedicated document/account lifetime before opening. Availability/chooser capture does not initialize or clone history. Navigation and Slides selection/index changes synchronously cancel the task before React state commits, and the final access getter also checks the immediate active-document ID. Meaningful editor document/selection transitions invalidate permanently; focus metadata does not. Each asynchronous boundary and final mutation rechecks access. The dedicated lifetime excludes only this task's busy flag; unrelated busy, source/document/index/selection/account changes and immediate account deadline expiry refuse the result, including after reauthentication. Cancel and unmount revoke the task without a fallback target. A stale file event cannot recapture a different document.

Inserted pictures receive bounded centered geometry preserving their initial aspect ratio, are selected/focused, and support preview-only pointer move/resize, frame arrows/Shift+arrows, numeric native geometry, alternative text and deletion. Each insertion/committed edit/gesture/deletion creates one history step; no-op/cancel creates none. Native insertion keeps fixed fields editable. No new image crop, rotation or advanced-arrangement controls are exposed.

## Verification

Local focused/API/interop and history tests and typecheck have passed. Authored browser/reader assertions are not acceptance evidence until their actual run passes.

```
node --experimental-strip-types --test ui-rebuild/tests/slides-picture-insertion.test.mjs ui-rebuild/tests/slides-pictures.test.mjs ui-rebuild/src/slides-text-boxes-legacy-validation.test.ts ui-rebuild/tests/slides-raster-security.test.mjs ui-rebuild/tests/slides-text-boxes-model.test.mjs ui-rebuild/tests/slides-text-boxes-menu.test.mjs ui-rebuild/src/slides-history.test.ts
ui-rebuild/node_modules/.bin/tsc -b ui-rebuild
# Root coordinates the sole full-build/browser slot first.
cd ui-rebuild
VITE_PRODUCT_TRIALS=true npm run build
SLIDES_PICTURES_ACCOUNT_REQUIRED=1 node --experimental-strip-types tests/browser-slides-pictures.mjs
python tests/validate-slides-pictures.py
```

The browser candidate covers native Blank/default PNG/JPEG and imported insertion, real chooser/focus/move/resize/alt/delete/history, no-op/cancel/refused inputs, old/new text ordering, thumbnails/slideshow, actual native/PPTX downloads/fresh reopen, original PPTX byte equality and delayed-decoder source/account changes. A cancelled chooser is followed by a real loaded-object geometry edit/Undo; same-task source Undo, editor selection away-and-back and tab switching are exercised before releasing a predecoded image, with explicit old-DOM-before-React-commit checks for source/tab cases. The independent reader compares exact embedded image SHA256/bytes to original fixtures, geometry, alt text, notes and paint order. Inputs/artifacts resolve from script locations, independent of working directory. Required account mode rejects external URLs and needs a trials-enabled production build. Ordinary mode makes no account-expiry claim.

## Coordinated local acceptance

The trials-enabled production build and required Picture account browser passed against `cfaa193` (compiled runtime `fcc66bd`) with zero page errors. All authored chooser/refusal, physical pointer move/resize, alt/delete/history, native Blank/default and imported download/reopen, ordering/thumb/slideshow, cancelled-chooser geometry, same-task source/selection/tab invalidation and expiry/OTP checks passed. The source and tab cases explicitly observed the old committed DOM before releasing the predecoded bitmap.

The independent reader passed on actual `native-ordered.pptx`, `default-jpeg.pptx` and `imported-picture.pptx`. PNG SHA256 is `bf5eafed3d8a1d85d63c6bfc7c8958019377d5da7aead3727e4f5e62cfab7450`; JPEG SHA256 is `d734ac403c3b1cef7635748c3118ce6c1ad1aea82d1a85c23441d4fd97341f3d`. Geometry (within 2 EMU), alt text, notes, native free-object order, default fixed-title editing and original PPTX byte equality were verified. This is local acceptance, not normal-CI clearance or publication; the root integrator owns those remaining stages.

The unchanged existing Horizontal Text Box, Font, Paragraph and Vertical alignment required-account browser regressions and their independent readers also passed on the same compiled artifact. The unchanged held-import browser passed through the native account fixture (a bare preview is not used for a trials-enabled artifact). All runs were serial; no source fix or additional build was needed after the Picture acceptance. The build/browser slot was then released to the PDF agent. Package/workflow wiring remains owned by the root integrator.
