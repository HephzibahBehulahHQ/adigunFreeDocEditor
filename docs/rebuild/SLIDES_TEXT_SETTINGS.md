# Source-backed Slides text settings

This UI-only batch adds a typed context inventory for Font and Paragraph on selected text/text-bearing boxes, plus source-backed settings bodies reused by the existing ribbon corner launchers. It does not wire a right-click handler or create formatting transactions. Root may integrate the two context routes separately. Pure vector objects with no editable text are not evidence of a text-box implementation.

The catalog exposes 23 draft fields in seven groups: Font (four), All text (three), Effects (two), Character Spacing (three), General paragraph settings (two), Indentation (five) and paragraph Spacing (four). Applying settings remains disabled. No public placeholder/developer status is added, and native draft values do not claim to reflect the selected document's actual formatting.

Confirmed routes/choices come from these official sources (also attached to individual catalog entries):

- [Font dialog](https://www.wps.com/academy/how-to-quickly-set-the-font-style/1861691/): right-click Font, Asian/Latin text font fields, four font styles, size, colors, underline controls, All Caps and Equalize Character Height.
- [Character spacing](https://help.wps.com/c/wps-slides-editing-collaboration/2079766033469612034-guide-to-using-character-spacing-feature-in-wps-slides?entry=category): selected text or text box, Font/Character Spacing, three spacing choices, amount and kerning checkbox.
- [Underline settings](https://help.wps.com/c/wps-slides-editing-collaboration/2079731853413339137-guide-to-using-the-underline-feature-in-wps-slides?entry=category): style and color fields. Specific style variants are not enumerated; that dropdown is displayed disabled without invented choices.
- [Indentation](https://help.wps.com/c/wps-slides-formatting-design/2104502282804121602-wps-slides-indentation-feature-user-guide?entry=category): before/after text, five units, special indent choices and amount.
- [Alignment](https://help.wps.com/c/wps-slides-editing-collaboration/2079769557611913218-guide-to-using-text-alignment-features-in-wps-slides): five horizontal choices and both text directions in the Paragraph dialog.
- [Spacing](https://help.wps.com/c/wps-slides-editing-collaboration/2079776027971756033-guide-to-using-the-line-spacing-feature-in-wps-slides): right-click Paragraph, line/custom spacing and before/after fields.

Exact current-version field arrangement, full right-click menu order, font discovery/font lists, further effects, underline-style variants, floating toolbar structure and contextual Text Tools tab remain reference/implementation gaps. This partial source-backed expansion is not full WPS parity. Existing formatting engines, model, history, file guards and the frozen background/Style/Layout batches are unchanged. Shared renderer files are unchanged in this batch. The current base includes the reviewed thumbnail menu native-keyboard isolation and structural selection cleanup; neither is replaced.

The settings body now provides actual Font/Character Spacing tabs and the documented Indents and Spacing tab. Keyboard tab switching preserves local draft field values. Catalog/unit checks verify the two typed context routes, all 23 unique sourced fields, confirmed choice sets and the explicit underline-style gap. Actual Chromium checks cover 2027×1000, 1440×1000 and 1024×650, native fields/checkboxes, keyboard tabs, persistent drafts, disabled processing and unchanged saved data/history. Captures/reports are under `ui-rebuild/work/browser/slides-text-settings/`. Context entries are exported for root wiring; they are not yet attached to application text right-click events. These are visibility/draft-interface checks, not functioning font/paragraph formatting or exact native-dialog geometry claims.

## Port to current editable-import base

Ported onto `689c25b` without changing the existing thumbnail menu, scene/model/history, file workflows or shared renderer. Actual browser coverage now includes 2027, 1440 and 1024 widths, imported editable text, native keyboard isolation on settings-body buttons, local native input undo, close-focus restoration and unchanged saved data/history. The typed context inventory remains unconnected to application text right-click events.

The earlier shared-renderer native Ctrl+Z bug on modal header Close buttons was fixed in the release base before this combined batch. The current imported-text browser checks explicitly cover initial header focus as well as settings-body buttons and local native input undo; no shared renderer changes are introduced here. The original source-batch warning remains historical context, not a current release blocker.

## Combined release candidate

The Font/Paragraph source batch `fbfeba66` and Page Setup source batch `e9300d8` are combined on release base `403e137`. Shared modal guards, clean File-only PowerPoint import details, the thumbnail keyboard/selection fixes and all editor/model/source/history logic remain unchanged from that base. Catalog regeneration retains 301 placements, with the two new size/settings commands explicitly unavailable for processing. The combined build and six catalog/reference tests pass, as do both settings browser suites, full Slides editing/native/PPTX/history/font regression and genuine vector clipboard regression.

A separate pre-existing canvas-fit issue was reproduced at 1024×650: the imported 4:3 title textbox overlaps the Home ribbon. The native settings guard test uses the fully visible imported body textbox without forced clicking or relaxed menu viewport checks. This settings batch does not change canvas geometry; the overlap was reported to the integration agent for a separate layout correction. Evidence screenshot: `ui-rebuild/work/browser/slides-settings-import-1024-650.png`.

## December 13 Font Apply increment

The new [bounded Font Apply profile](SLIDES_FONT_APPLY.md) supersedes this historical draft-only description for Latin family, four styles, point size and RGB color in the Font launcher. Its remaining Font fields are disabled. Paragraph settings remain draft-only. The explicit current evidence and root-binding requirements are in that profile; the earlier visibility checks do not establish end-to-end formatting or complete parity.

## December 13 Paragraph alignment increment

[Paragraph Apply](SLIDES_PARAGRAPH_APPLY.md) now connects only Left/Center/Right/Justified for selected whole paragraphs through the existing guarded binding. Unsupported Paragraph settings remain disabled. This supersedes the historical draft-only description for alignment, with native/imported PPTX round-trip, history, preserved marks/source and account-expiry acceptance recorded in the bounded profile.
