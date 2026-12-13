# Imported Slides text-box vertical alignment

This increment connects only Align Text → Top/Middle/Bottom for an existing selected imported PowerPoint text box. The existing `verticalAlign` model, renderer flex alignment, PPTX `bodyPr@anchor` import and genuine writer `valign` already support this property. Native fixed title/content boxes, images and vector shapes remain unavailable. No table schema or fixed-slide layout conversion is introduced.

`alignSlideTextBox(scene, objectId, alignment)` is an immutable primitive plan: it validates the existing scene/text target and returns a new scene changing only `verticalAlign`, or undefined for a no-op. Omitted alignment means Top; choosing Top does not materialize a redundant field. Text, rich marks, geometry, defaults, notes, other objects/slides and original source remain outside the patch.

The native menu captures its target once per open instance through the module wrapper's forwarding of the existing `renderMenuHeader` API. Rerenders never recapture a different object. Current binding/scene/object/access identity is checked again at command dispatch. The menu preserves native keyboard focus and radio checked state. A stale command reports refusal rather than success.

## Root binding contract

Exports from `slides-vertical-align.ts`:

```
SlideVerticalAlignment = 'top' | 'middle' | 'bottom'
SlideVerticalAlignmentSnapshot = { identity: string | number; scene: PptxSlideScene; objectId: string }
SlideVerticalAlignmentBinding = {
  capture(): SlideVerticalAlignmentSnapshot | undefined;
  apply(snapshot, alignment): boolean;
  onRejected?(message: string): void;
}
```

Pass `verticalAlignment={binding}` to `SlidesRibbonConnected`.

1. Capture from root's **latest** document/slide and selected scene-object ID. Use the existing SlideHistory session's synchronous scene when present (fallback to current document slides), so a same-task text edit is visible before React rerenders; return undefined unless it is a text object, account access is currently valid and the workspace is not blocked/busy. This is whole-object alignment; it does not require an active text range or focused editor.
2. Include selected scene-object ID in a monotonic context epoch alongside document/model reference, slide, account status/deadline and blocked state. Object A→B→A must not restore an old captured token. Check account deadline with `performance.now()` immediately, not just the interval-driven remaining value.
3. In apply, recapture and require equal primitive identity, exact scene reference and object ID. Recheck current render/document context before using any closure-based update helper. Build the replacement from the latest authoritative history slides, not a stale render closure. Validate before creating a new baseline session when that would change the scene reference. Call `alignSlideTextBox` against that current scene; return false without history on undefined/no-op.
4. Commit existing SlideHistory before and after one selected-slide scene replacement, using the existing `${index}:object:${objectId}` key. Preserve all other document fields, including `pptxSource`. A rejected update must return false. Use current scene-object selection for subsequent commands; no selected-editor inference is needed.
5. `onRejected` can use root's normal toast setter. Module code never simulates successful persistence.

Root owns main/object-target integration. No main/shared model/OfficeRibbon/package/workflow edits are included in the module.

## Current verification and remaining gates

- `node --experimental-strip-types --test ui-rebuild/tests/slides-vertical-align.test.mjs ui-rebuild/tests/slides-vertical-align-menu.test.mjs`: 5 passed. Covers immutable exact one-property patch, default Top no-op, stale scene/object/account identity, native/non-text/busy refusal, one history undo/redo parent refusal/exception reporting, and React menu capture across rerenders/close/remount.
- `ui-rebuild/node_modules/.bin/tsc -b ui-rebuild`: passed.
- Production build/browser acceptance and independent python-pptx reader are prepared, but **not run yet** pending root's binding and serialized slot. New scripts are `browser-slides-vertical-align.mjs` and `validate-slides-vertical-align.py`; artifact paths resolve through `import.meta.url`/`__file__` from any caller directory. Ordinary mode tests scene/download/menu/history against a normal compiled build and explicitly reports account expiry/OTP as skipped. Required account mode is `SLIDES_VERTICAL_ACCOUNT_REQUIRED=1 node ui-rebuild/tests/browser-slides-vertical-align.mjs` with a compiled `VITE_PRODUCT_TRIALS=true` build; it always uses the local native account Worker fixture and rejects `SLIDES_VERTICAL_URL`. Ordinary diagnostic runs may use that URL override without claiming account acceptance.

The browser candidate checks native unavailable invariants; keyboard menu focus; actual rendered text position; exact scene/rich/geometry/notes/source preservation; one undo/redo and no-op; actual native project/PPTX download and fresh document reopening; original source bytes; same-task source edit plus held-menu click, and account expiry/OTP reauthentication. Independent Python reads all three editable anchor values, retained geometry/notes and unchanged rich italic/color/size.

This is a bounded conventional operation, not complete text-box, Paragraph, import-fidelity or WPS parity. AI/Tools remain paused; publishing remains root-owned.
