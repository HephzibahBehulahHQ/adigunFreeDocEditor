# Imported PPTX scene model and renderer

This isolated increment replaces neither main nor model automatically. Root owns file opening, native persistence/history, PPTX import/export and slideshow integration. The importer is coordinated separately with the Slides agent. A scene is not a two-slot title/subtitle template: its ordered object array preserves each supported imported object's independent geometry and content.

## Shared contract

`PptxSlideScene` has `version:1`, physical `width`/`height` in inches, RGB hex `background`, and `objects` in original back-to-front order. Each object has a unique ID, normalized `x/y/width/height`, optional degree rotation and opacity. Geometry can extend off-slide; zero-height/width lines are allowed. Unknown properties are rejected.

- Text: `text`, optional matching `SlideRich`, point font size, bounded local font family, RGB color, paragraph/vertical alignment, fill and uniform point margin.
- Image: embedded raster data URL, alt text, horizontal/vertical flips and fractional source crop. No HTTP, file or script URLs, SVG or remote fetching.
- Shape: rectangle, rounded rectangle, ellipse, line, arrow or triangle, with optional fill/stroke/point line width.

`isPptxSlideScene` validates the per-slide profile; `isPptxScenes` additionally enforces cumulative deck bounds. Limits: 200 slides, 200 objects per slide/1000 total, 1 MiB UTF-8 text, 4 MiB decoded per image, 12 MiB encoded image URLs in aggregate, 32 megapixels per raster. PNG/GIF/WebP/JPEG dimensions are checked before browser rendering; JPEG metadata scanning is bounded to approximately 256 KiB. Header validation is not full image-stream certification: the browser's real decoder may reject corrupt pixels and reports that through `onRejected`.

`sceneObjectsInInches(scene)` validates and returns the same ordered objects with geometric coordinates converted to inches. It keeps rich text, image bytes, styles and rotation for the actual writer. It does not insert template accents or remap objects into title/subtitle slots. Root must use the scene's actual physical aspect/layout and retain crop/flip semantics when writing supported objects.

## Renderer API

`ImportedSlideScene` accepts `scene` and optional `readOnly` (default false). Editable text uses the existing real SlideText/Tiptap engine for each box. `onTextChange(id,text,rich,formatting)` accepts a boolean or void result; explicit false rejects an edit. `onEditor(id,editor|undefined)` identifies the focused box for existing ribbon formatting, with normal editor cleanup. `onRejected(message)` surfaces genuine decoding/validation failures; `onEditingEnd(id)` lets root commit history boundaries.

`onSelect(id)` / `selectedObjectId` support root selection. `onObjectChange(id,{x?,y?,width?,height?,rotation?})` is the geometry contract. Images/shapes have real Arrow/Shift+Arrow movement callbacks when supplied; drag/resize/property panels remain root/follow-up work, not claimed complete here. Root must validate/publish patches and implement genuine per-object history. If text mutation is not connected, the editor rejects changes rather than implying they were saved.

Read-only mode uses SlideRichView, creates no text editors, removes selection outlines/focus targets and does not issue editing/selection callbacks. Use it for thumbnails and slideshow frames. Aspect ratio, point-to-canvas font scaling, rotated object boxes, original z-order and embedded images are retained. The renderer does not flatten a slide into one image.

## Verification and limits

Four scene unit tests cover native JSON persistence, physical writer handoff/order, genuine off-slide and zero-line geometry, cumulative limits, duplicate IDs, unsafe metadata/remote images, inconsistent rich text and raster pixel bounds. The fixture raster is generated with Pillow and actually decoded by Chromium.

`tests/browser-pptx-scene.mjs` self-starts an isolated 4182 Vite harness (or uses exact `PPTX_SCENE_URL`). At 1440/1024 it edits two independently positioned text boxes, checks focused editor IDs and untouched image/rotation data, moves an image via keyboard, verifies original object order/aspect and actual image decoding, then confirms read-only rendering without editors or selection outline. No remote request occurs while editing. `tests/validate-pptx-scene-visual.py` independently reads actual browser screenshots with Pillow and verifies the cropped raster's displayed blue pixels. Artifacts: `work/browser/pptx-scene/`.

This component proof does not certify the owner's laptop file or every OOXML feature. Master/layout resolution, unsupported groups/SmartArt/charts/effects, raster import conversion, unsupported fonts, asymmetric margins, text metrics/autofit and additional native drawing presets require importer/exporter handling and truthful compatibility reporting. Rounded corners use a supported default geometry; exact preset adjustments are not reconstructed here. Root must verify actual PPTX opening, editing, save/reopen and independent Office package readers before calling the file workflow fixed or live.
