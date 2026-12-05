# Sheets ribbon handoff — 2026-12-05

Owner source: specifications/workspaces.txt, Sheets lines 50–79, plus Home/shared editor requirements. AI label is Adigun AI.

## Integration

sheets-ribbon-catalog.ts defines ordered tabs/groups/nested commands and implementation metadata; sheetsOfficeRibbonTabs() returns shared renderer tabs. SheetsRibbon.tsx props: tab, onCommand, view, filterActive?, blocked?. sheets-ribbon-commands.ts exports runSheetsRibbonCommand(id, callbacks) and planSheetsRibbonClear(cells, range).

Root wires sheetClipboardAction, sheetAutoSum, fillSheet, openSheetSort, toggleSheetFilter, openSheetDuplicates, sheetFindAction, changeSheetView, current view getter and footer Zoom focus. Clear: captureSheetClipboard() → planSheetsRibbonClear(snapshot.cells,snapshot.range) → applySheetClipboard(snapshot.id,plan.cells,plan.range). Existing applySheetClipboard supplies history and persistence. Calculate Now must commit current editor/formula input and refocus grid: formulas already recalculate reactively. Unsupported callback must show exact reason in an honest capability explanation, not a generic successful settings panel.

## Official sources researched

- https://help.wps.com/d/2104459909831184386 — basic tabs Home/Insert/Page Layout/Formulas/Data/Review/View; customization and contextual tabs. This reference does not establish Tools/Premium Sheets top tabs.
- https://www.wps.com/academy/set-page-and-margin-at-page-setup-in-excel-quick-tutorials-1863056/ — Page Layout > Settings > Page Setup; Page/Margins/Header-Footer/Sheet sections.
- https://www.wps.com/academy/page-setup-and-print-out-for-spreadsheets/1861962/ — orientation, Page Layout > Print Titles.
- https://www.wps.com/office-quick-solution/document-file-issues/delete-hidden-columns-and-repeat-print-headings-in-wps-office-spreadsheets/ — Orientation/Margins/Scale to Fit.
- https://www.wps.com/academy/how-can-we-set-the-margins-of-the-table/1861477/ — three margin presets and Custom Margins.
- https://help.wps.com/articles/how-to-add-and-delete-a-comment-in-wps-spreadsheets — Review > New Comment, Comments group.
- https://help.wps.com/c/wps-sheets-editing-collaboration/2104459958057291777-wps-sheets-add-delete-comment-guide — show/hide all comments through Review.
- https://help.wps.com/c/wps-sheets-editing-collaboration/2104459914885320706-wps-sheets-protect-workbook-feature-guide — Review > Protect Workbook; separate Protect Sheet semantics.
- https://www.wps.com/academy/track-changes/1863221/ — Review > Track Changes > Highlight Changes.
- https://help.wps.com/d/2100068840358604802 — AI tab > Operate Tables.
- https://help.wps.com/c/wps-ai-data-assistant/2100068834230726658-doc-2100068834230726658 — AI tab > AI Sheet Assistant.

These supplement absent Page Layout/Review/AI prose; exact installed desktop-version ordering, complete current Sheets Tools/Premium content, unnamed galleries/presets, and visual fidelity still require matching screenshots. No exact full WPS parity claim. Gallery choices supplement required controls and do not replace missing commands.

## Gaps

Font/cell/number formatting, persistent formatting history, row/column insertion/deletion/sizing, cell merging, tables/pivots/charts/drawing objects, print layout/pagination, reviews/comments/protection, XLSX import/export and AI execution are incomplete. Displaying controls does not complete engines. Only callback-backed commands are marked implemented, subject to root integration and real-browser checks. No independent commit/deploy/dist build by this agent.

## Owner-requested supplemental tabs

Tools and Premium are now visible shared-suite additions from the owner Docs screenshots, placed before Adigun AI. They supplement the original eight required Sheets tabs (ten total). Their presence is not evidence that these exact tabs, grouping or controls match the current WPS Sheets version. Tools includes Run Macro, Macro Security, Add-ins, COM Add-ins, Adigun Add-ins and Development Tools. Premium includes export/image/OCR/conversion/recording and Sheets-specific Adigun AI entry points. Their engines remain unsupported and activation gives explicit limitations. Native legacy helper controls may coexist as supplemental quick actions outside the catalog inventory; root owns that integration.
