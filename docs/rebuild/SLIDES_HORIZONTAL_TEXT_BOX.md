# Horizontal Text Box increment

Candidate implementation based on `3160c9f`; publication and actual browser acceptance remain separate. This does not complete the remaining Slides creation, Table, or full compatibility scope. The existing Table foundation proposal remains pending.

## Bounded model and interaction

Native slides optionally retain `textBoxes: PptxSceneText[]`, separately from fixed title/content and native vector shapes. Imported slides append a real text object to their existing `pptxScene.objects`. A slide cannot store both collections. Empty insertion stores an empty string, never hint text. New objects use Calibri 18 pt, left/top alignment and zero margins. Native color inherits the slide theme body; imported text gets a contrasting explicit color. Native Blank slides render/export the collection even though their fixed fields remain hidden.

Only existing Home/Insert horizontal-text-box commands are connected. Selection focuses the genuine text editor. Existing rich text, Font and Paragraph operations use that editor. Escape moves from editor to object frame, then deselects. Frame arrows move; Shift+arrows resize. Bounded unrotated boxes have a move handle and lower-right resize handle. Pointer previews do not mutate the model and pointer release creates one history boundary. Cancel, lost capture, blur or changed source/selection/access discards previews. Native geometry fields use percentages; Delete removes the selected free box. Existing imported text properties remain available. No rotation or advanced arrangement was added.

Insertion captures source/index and account/selection lifetime once per menu open. The final handler rechecks current access and source. Account deadlines are checked immediately, independently of timer rendering. Text updates require the current editor and compare the transaction's original ProseMirror document with the authoritative history model, so pending own edits can accumulate without overwriting a newer external source. Geometry/delete require the exact selected object reference. Notes/fixed fields build on the authoritative history slides to retain newly inserted objects.

## Limits and file behavior

Native free boxes are limited to 100 per slide, within the slide, at least 4% wide/high and unrotated. Existing imported scene limits remain unchanged. Decks with native free boxes enforce a combined 1 MiB text/notes budget, 16,384 rich records, 1,000 text objects (including two fixed fields per native slide), 3,400 objects and 2,000 native vector shapes. Imported images count toward total objects but not text objects. Existing no-free-box native files retain the prior aggregate acceptance profile.

The PPTX writer marks only stable-ID known text shapes as explicit DrawingML text boxes. Genuine empty boxes include end-paragraph font/size/color defaults. The parser narrowly retains empty `p:sp` elements with `p:cNvSpPr txBox="1"`, omitting placeholders and decorative empty inherited shapes. Existing nonempty rich-text XML is locked against the `3160c9f` writer, allowing only intentional stable shape names and explicit txBox metadata to differ. Native project serialization retains optional boxes; original imported PPTX bytes remain untouched.

## Verification commands

From `ui-rebuild` (test artifact paths resolve from their scripts):

```
node --experimental-strip-types --test tests/slides-text-boxes-model.test.mjs tests/slides-text-boxes-menu.test.mjs tests/slides-pptx-import.test.mjs
VITE_PRODUCT_TRIALS=true npm run build
SLIDES_TEXT_BOX_ACCOUNT_REQUIRED=1 node --experimental-strip-types tests/browser-slides-text-boxes.mjs
python tests/validate-slides-text-boxes.py
```

The browser candidate uses actual native project/PPTX downloads, fresh reopen, native Blank/default and imported insertion, rich text, physical move, keyboard resize, history, source preservation, held-menu source refusal, and production lease expiry/OTP. Required account mode rejects external URLs and requires a trials-enabled build; ordinary mode does not claim account acceptance. Reader checks use `python-pptx` on browser downloads. Browser and reader acceptance must be recorded after they pass; authored assertions alone are not acceptance evidence.

## Local evidence on runtime `62e1198`

The trials-enabled production build and required-account Horizontal browser passed with zero page errors. Actual downloaded native/imported empty/populated PPTX passed the independent reader. The existing Font, Paragraph and imported vertical-alignment required-account browsers and independent readers also passed against the same artifact. The first Horizontal diagnostic targeted an original box covered by a new box; it was corrected to use the physically accessible new box, retaining all source/account assertions. An initial empty-default reader assumption was corrected to inspect the actual end-paragraph character defaults. Earlier logs are retained as invalidated diagnostic runs.

The legacy held-import regression initially failed through bare preview with a trials-enabled artifact (suite inert without the native account fixture); the unchanged driver passed when wrapped with the existing native account server. The enhanced required-account Horizontal run and reader also passed, including gesture no-op, Escape cancellation, Delete/Undo and imported-empty fresh PPTX reopen. A subsequent narrow test-only supplement passed using a real lower-right handle drag: rendered width/height grew, exact model position/text/style/notes remained unchanged, one Undo/Redo restored the exact before/after slides, and the resized native project freshly reopened. The independent reader verified actual exported PPTX geometry from that same resized artifact series. Pointer move, pointer resize and keyboard resize therefore have local browser evidence. Final root integration and live verification remain required. No deployment has been performed by this module agent.
