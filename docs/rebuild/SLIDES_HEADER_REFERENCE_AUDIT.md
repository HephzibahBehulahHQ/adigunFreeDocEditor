> Historical source audit preserved from the earlier prepared batch. Later File/open/save and keyboard changes remain authoritative in the current editor; this audit adds no runtime header changes.

# Slides header reference audit

This read-only audit compares the owner's Presentation Home/Insert screenshots, the workspace specification and official WPS guidance. It does not change shared header markup or claim exact parity. The later owner instruction requires clean public feature labels; unfinished implementation status belongs in repository records.

| Surface | Confirmed reference | Current gap and constraints |
| --- | --- | --- |
| Quick Access | Owner specification names Save, Undo, Redo and Print; screenshot also shows a print-preview icon and an additional unidentified glyph | Current shared header has Save, Undo, Redo and Print, in a different order. Do not assign a name or behavior to the unidentified glyph. |
| Undo dropdown | Official Slides guide describes a list of undoable actions and rollback through a selected action | Missing dropdown. Entries must eventually come from real per-document history, not invented sample actions. Existing history has boolean availability and single-step methods, without a public action-list API. |
| Arrow following Undo/Redo area | Two small arrows are visible in the screenshot's Quick Access area | Undo history is documented. The other arrow may represent toolbar customization; a separate Redo-history menu is not established by the available sources. Do not invent both menus or a third arrow. |
| Print Preview | Official guidance gives both Quick Access and application-menu Print entry paths | Missing preview surface. The source describes content selection, slide frames, hidden-slide handling and closing preview. Existing browser Print is not proof of that preview interface. |
| Quick Access customization | Official Academy documents Options → Quick Access Toolbar with available/current command lists, add/remove and reordering | Missing settings surface. Exact command inventory, customization-menu order and target-version placement remain unverified. |
| Search | The owner screenshot has a magnifying-glass control beside the AI tab | Missing control. Its expanded contents and shortcut are not supplied. Official ribbon help mentions search, but another official article warns that WPS versions/platforms do not provide a universal Microsoft Tell Me/Alt+Q equivalent. Do not assume its scope is commands, document content or files. |

## Source-backed settings inventory

- Print Preview: slides; handouts with 1, 2, 3, 4, 6 or 9 slides per page; notes pages; outline view; hidden-slide and frame toggles; close preview. These establish candidate visible controls, not supported print processing or exact current-version geometry.
- Undo/Redo configuration: File → Options → Edit exposes an undo/redo step setting. The official page inconsistently states default 30 in its steps and 20 in its FAQ, while giving a maximum of 150. Our current engine is bounded to 100. Do not silently change engine limits or present an unverified default as exact parity.
- Quick Access configuration: available/current commands, Add, Remove, move up/down and confirmation. No specific unverified command list should be fabricated.

## Official sources

1. [Print Preview guide](https://help.wps.com/articles/how-to-use-print-preview-tab-in-presentation) — official search-index text supplied the content choices; direct page opening failed during this audit. Treat current-version layout as unverified.
2. [Slides Undo and Redo guide](https://help.wps.com/c/wps-slides-editing-collaboration/2101969046303014914-guide-to-using-undo-and-redo-feature-in-wps-slides?entry=category) — single-step commands, undo-history dropdown and Edit options.
3. [Quick Access customization](https://www.wps.com/academy/how-to-customize-the-quick-access-toolbar-quick-tutorials-1862134/) — Options route and command-list/reordering controls.
4. [Slides ribbon guide](https://help.wps.com/c/wps-slides-quick-start/2104502262931509250-wps-slides-ribbon-feature-usage-guide) — grouped tools, dropdowns, search and customization.
5. [Command-search version caveat](https://www.wps.com/blog/find-commands-quickly-wps-office/) — warns against assuming Microsoft Tell Me/Alt+Q equivalence.
6. [Presentation printing introduction](https://www.wps.com/academy/explanation-on-wps-presentation-printing-interface/1861471/) — further official printing reference for subsequent comparison.

Owner screenshot placement takes precedence over differing general guides. Additional screenshots or matching-version evidence are required before claiming complete submenu or header equivalence. AI processing and the frozen background/Style/Layout engine increments remain held. Root coordinates any subsequent implementation and publication.
