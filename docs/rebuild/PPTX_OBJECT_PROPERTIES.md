# Imported object properties — isolated component

`ImportedObjectProperties({object,onChange,onDelete,onClose})` edits one validated PptxSceneObject. Root owns selection, patch merging, `isPptxSlideScene` validation, source publication, history and main integration. No main/model or frozen scene-renderer edits are included.

`ImportedObjectPatch` covers normalized `x/y/width/height`, degree `rotation`, text `fontSize/color/fill`, image `alt`, shape `stroke/lineWidth`, and matching text `rich` updates. Position/size fields display percentages and convert back to normalized units. Numeric drafts commit on Enter or blur; Escape restores the current value. Invalid bounds do not publish; parent rejection restores the numeric field and shows a genuine error. External object changes update values; changing object ID resets field subtrees.

Text size/color changes also update existing rich text-style marks across the box, preserving other marks. This prevents imported inline styles from masking a whole-box formatting change. Font sizes round to two decimals to match the existing SlideRich profile. Image alt updates on Enter/blur. Delete and Close call their actual parent actions. No persistence or simulated save is added.

Actual browser checks at 1440/1024 use the real renderer and parent validator: edit normalized position/size/rotation, verify changed text rich size/color and actual DOM color, preserve bold, reject a parent-disallowed patch and out-of-bounds draft, change image alt/size, change shape fill/stroke/width, and execute actual delete/close callbacks while retaining original remaining-object order. No page errors. Self-starting harness: `node tests/browser-pptx-object-properties.mjs` (port 4182; optional exact `PPTX_PROPERTIES_URL`). Screenshots/report: `work/browser/pptx-object-properties/`.

The component is ready for root wiring, not a claim that the user's entire PPTX workflow is already live. Pointer drag/resize, opacity, crop editing, alignment, preset adjustments and mixed-value font controls remain separate follow-up scope; existing keyboard scene-object movement is already available through the renderer's `onObjectChange` contract.
