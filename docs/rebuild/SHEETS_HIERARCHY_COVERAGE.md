# Sheets hierarchy coverage against external references

Read-only audit, 2026-12-06. App baseline `fdb5e778`. This is a coverage map before structural implementation; nothing below is marked fixed by this document. AI work and the separate XLSX export preparation are paused. No exact WPS parity is established.

## Reference precedence

The owner specification is `specifications/workspaces.txt:50–79`, with shared header/File requirements at lines 15–21. It explicitly enumerates Home, Insert, Formulas, Data and View controls, but does not enumerate every dropdown item or the Page Layout/Review ribbons. Tools/Premium are required by the owner's later suite rule, without matching complete Sheets desktop captures. Docs and Slides screenshots do not prove Sheets hierarchy.

The official WPS Help Center's [copy/paste guide](https://help.wps.com/c/wps-sheets-quick-start/2101962058915512321-wps-sheets-copy-paste-and-cut-feature-guide?entry=category) supplies directly inspected desktop images: [Copy menu](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/21/fed245375d5742bdad64d50cf8068bd1.png) and [Paste menu](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/21/c35966c35a1948cca4081665758c529c.png). These are cropped Home references, not a complete version-matched suite screenshot set. The guide says no version restriction; this does not prove every platform has identical positioning.

## Coverage map

| Area | Present in current interface | Confirmed missing or different hierarchy | Remaining reference limits |
| --- | --- | --- | --- |
| Ordered tabs | All eight owner-listed tabs, with Adigun AI branding; supplemental Tools/Premium | No owner-listed tab missing | Tools/Premium placement and full desktop variants unverified |
| Home Clipboard | Paste split, Cut, Copy, Format Painter; working existing clipboard callbacks | Copy lacks arrow and Copy as Picture entry. Paste only contains Paste/Paste Values; reference shows more choices. Clipboard geometry differs: reference places Format Painter left, Paste next, Cut/Copy stack right | Reference screenshot supplies exact visible choice order below |
| Home Font | Family/size, Bold/Italic/Underline, specified Borders, fill/font pickers | Reference screenshot also shows Grow Font, Shrink Font, Strikethrough and Clear Formatting eraser, absent from catalog | Full border/palette gallery and font list are not established by the abbreviated owner list; do not treat five fonts as exhaustive |
| Home Alignment | Top/Middle/Bottom and Left/Center/Right, Wrap, Merge dropdown | Reference screenshot shows Orientation dropdown and indent-related icon controls absent from catalog | Exact indent labels/options need an accompanying guide; screenshot is cropped at right |
| Home Number | All six specified choices, currency/percent/comma/decimals | No omission from explicitly listed owner choices | Accounting/Date processing unavailable; full native WPS format list/dialog not proven complete |
| Home Styles | Conditional Formatting, Highlight Cells Rules, Data Bars; table/cell style parents | Official guide confirms additional Top/Bottom Rules, Color Scales, Icon Sets, New Rule and Manage Rules paths absent here | Full gallery presets/ordering/version not captured |
| Home Cells | All owner-listed Insert/Delete/Format parents and explicitly named choices | Context-menu entry routes absent | AutoFit is a single generic entry; exact current desktop submenu names require matching detail |
| Home Editing | AutoSum and its five owner choices; Fill/Clear/Sort/Find parents | Official Academy confirms Custom Sort path absent from Sort & Filter | Full Find/Fill/Sort option set and current ordering remain unverified |
| Insert | All owner-listed commands; four chart choices and limited picture/shapes choices | No omission from explicitly enumerated owner list | Full chart/shape/table/picture galleries and object-context tabs not established; persistent objects mostly unavailable |
| Page Layout | Existing page setup/scale/sheet options visible | Cannot certify complete hierarchy from supplied abbreviated source | No owner-matching complete Page Layout desktop screenshot; presets/layout remain reference gaps |
| Formulas | All owner-listed category labels and Calculate Now | Financial/Logical/Text/Date & Time are leaves, not inspectable categories | Category dropdowns are likely incomplete, but exact current desktop categories/functions/order not yet evidenced; no invented function inventory |
| Data | All owner-listed labels, working existing sort/filter/duplicates routes | Official Academy gives Text to Columns nested methods, but current command is a leaf | Splitting methods listed below are source-supported; current version/platform positioning still needs screenshot |
| Review | Comments, protection and changes controls visible | Cannot certify complete hierarchy from owner source | Full proofing/comment/protection desktop reference missing |
| View | All owner-listed controls visible | Official Help describes Freeze Panes parent under View; ours exposes only Freeze Top Row there. Data freeze dropdown lacks explicit Unfreeze and dynamic area paths | Help also describes Home Freeze menu, differing from owner's Data placement; preserve owner paths and label version difference |
| File/header | Existing shared tabs, Save/Undo/Redo/Print, AutoSave, Share and File menu | Owner requires New→Docs/Sheets/Slides/PDF; current chevron opens modal rather than submenu. Formula-strip X/check/fx are decorations rather than actionable controls | Login/account/search/title treatment needs module-matching full header reference for pixel parity |
| Cell/row/column context | Browser native context only; existing grid selection/clipboard remains | Official guides confirm spreadsheet Copy/Cut/Paste/Special, Insert/Delete and Format Cells context routes; no custom context hierarchy exists | Complete context menu order and selection-specific differences need matching screenshots |
| Sheet tabs/status | Sheet1/Sheet2/+ and zoom/selection statistics visible | Sheet2/+ open generic panels; row/column resizing missing; status Normal disabled and Page Layout view not implemented | These are functional gaps, not evidence that visible labels complete the product |

## Directly observed clipboard submenu inventory

The inspected Paste screenshot shows, in order: Paste; Keep Source Formatting; Values; Formulas; No Border; Transpose; Paste as Picture; Keep Text Only (disabled); Paste Special…. Preserve separators as shown when implementing. The Copy screenshot shows Copy and Copy as Picture…. Existing genuine native clipboard/Paste Values behavior must remain connected; adding unavailable choices must not fabricate processing success.

## Additional official sources supporting omissions

- [Conditional formatting guide](https://help.wps.com/c/wps-sheets-editing-collaboration/2104459958829043714-wps-sheets-conditional-formatting-feature-guide?entry=category) and [Academy overview](https://www.wps.com/academy/apply-conditional-formatting-to-data/1863553/) establish additional rule families and rule-management entry paths.
- [Custom sorting](https://www.wps.com/academy/custom-sorting-in-wps-spreadsheet/1861420/) establishes a Custom Sort menu entry and dialog with sorting levels; our simple sort engine does not implement full color/font/multilevel behavior.
- [Text to Columns](https://www.wps.com/academy/series-course/How-to-Process-data-with-Text-to-Columns/1863544/) identifies Smart Split Columns plus Delimiter, Text Type, By keyword and Fixed Width methods.
- [Freeze Panes](https://help.wps.com/c/wps-sheets-editing-collaboration/2104459917406097410-wps-sheets-freeze-panes-feature-guide?entry=category) identifies View/Home dropdown parents, top row, first column, dynamic selected row/column/combined area and Unfreeze paths. This differs from the owner's simplified Data entry; do not silently substitute versions.
- [Insert/delete cells](https://help.wps.com/c/wps-sheets-editing-collaboration/2104459955200970753-wps-sheets-insert-delete-cell-feature-guide?entry=category) and [cell formatting](https://www.wps.com/academy/how-can-we-format-cell-values/1861436/) confirm right-click entry routes.

## Next structural increment proposed, not implemented

Start with the directly photographed Clipboard parents/choices and its reference layout, preserving all existing real clipboard actions and disabled unavailable operations. Then add the source-confirmed missing Conditional Formatting families and Custom Sort path. Shared File New hierarchy belongs to the root/shared-chrome owner. Keep broader contextual menus, category inventories and version-dependent layouts explicitly incomplete until supported by authoritative detail. Counts and tests generated from our catalog alone cannot certify this coverage.

## First visibility increment

The photographed Clipboard order and nine Paste choices are now represented, with Copy split and Copy as Picture. Paste Special opens a clean feature dialog with source-confirmed Values, Formats and Paste Link choices, rather than inventing a nested menu absent from the photographed interface. Existing native Copy/Paste and Values callbacks remain real; unavailable choices open a clean accessible feature panel with selection context and disabled Apply. The latest owner correction removes public implementation-status wording; pending engine status stays in this repository. This is interface visibility, not a new picture/transposition/formula-paste engine. The reference's disabled Keep Text Only choice is intentionally inspectable under the owner's later placeholder-visibility rule. Photographed separators use the shared renderer’s separatorBefore support (dependency f2ed713); exact visual parity remains open.

Regression evidence: 20 catalog/command/history unit tests; full three-width menu/geometry traversal; genuine native clipboard and Paste Values browser scenarios; dedicated photographed-order/placeholder browser test checks raw contents, dirty state and undo remain unchanged. Actual captures are reproducible under ignored `ui-rebuild/work/browser/sheets-hierarchy/`. Other coverage-map omissions above remain pending.
