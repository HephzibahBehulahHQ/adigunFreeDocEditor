# Docs screenshot inventory

The owner’s latest nine Docs ribbon screenshots are the primary visual source. This inventory records visible controls, not completed functionality. Group captions are editorial groupings of screenshot separators; screenshots do not display group labels. Original specification corroboration: `specifications/workspaces.txt:25–39` and `specifications/home.txt:98–120`.

Brand substitutions: WPS AI → **Adigun AI**; WPSArt → **Adigun Art**; WPS Add-ins → **Adigun Add-ins**. COM Add-ins names a compatibility technology, not our branding.

## Counted coverage

| Tab | Groups | Visible controls | Known nested entries |
| --- | ---: | ---: | ---: |
| Home | 6 | 46 | 50 |
| Insert | 9 | 25 | 5 |
| Page Layout | 4 | 22 | 12 |
| References | 6 | 20 | 0 |
| Review | 7 | 21 | 0 |
| View | 6 | 23 | 0 |
| Tools | 2 | 6 | 0 |
| Premium | 5 | 22 | 0 |
| Adigun AI | 6 | 21 | 0 |
| **Total: 9 tabs** | **51** | **206** | **67** |

Counts include each numeric margin field and each visible style card/gallery opener separately; do not treat duplicated commands on different tabs as a single control. Quick-access chrome is excluded. Nested counts are only choices supported by the supplied specification or current controls, not claimed unseen WPS dropdown parity. Table grid is one interactive picker, not 80 separately listed menu commands.

## Ordered screenshot controls

### Home

- **Clipboard:** Format Painter, Paste ▾, Cut, Copy.
- **Font:** Font Family ▾, Font Size ▾, Grow Font, Shrink Font, Change Case ▾, Clear Formatting, Bold, Italic, Underline ▾, Strikethrough ▾, Superscript ▾, Text Effects (unverified tooltip) ▾, Text Highlight Color ▾, Font Color ▾, Text border icon (unverified tooltip).
- **Paragraph:** Bullets ▾, Numbering ▾, Decrease Indent, Increase Indent, Character spacing icon (unverified tooltip) ▾, Horizontal arrows icon (unverified tooltip) ▾, Sort icon (unverified tooltip) ▾, Ruler icon (unverified tooltip), Align Left, Center, Align Right, Justify, Distributed Alignment, Line & Paragraph Spacing ▾, Shading ▾, Borders ▾.
- **Styles:** Normal, Heading 1, Styles Gallery ▾.
- **Editing:** Find and Replace ▾, AI Spell Check ▾, Parallel Translate, Select ▾, Select & Translate.
- **AI formatting:** AI Formatting ▾, Document formatting icon (unverified tooltip) ▾, Overlapping pages icon (unverified tooltip) ▾.

### Insert

- **Pages:** Blank Page ▾, Cover Page ▾, Breaks ▾, Page Number ▾, Header & Footer.
- **Tables:** Table ▾.
- **Illustrations:** Pictures ▾, Document ▾, Screenshot ▾, Shapes ▾, Icons.
- **Text and charts:** Text Box ▾, WordArt ▾, Chart, Adigun Art.
- **Symbols:** Symbol ▾, Equation ▾.
- **Comments:** Comment, Envelopes.
- **Links:** Link, Bookmark.
- **Document parts:** Quick Parts ▾, Attachments ▾, Drop Cap ▾.
- **Resources:** Resources.

### Page Layout

- **Page setup:** Margins ▾, Top margin, Bottom margin, Left margin, Right margin, Orientation ▾, Size ▾, Columns ▾, Text Direction ▾.
- **Page background:** Themes ▾, Cover Page ▾, Page Borders, Page Color ▾, Watermark ▾, Genko Setting, Line Numbers ▾.
- **Sections:** Blank Page ▾, Breaks ▾, Section Pane, Delete Section.
- **Headers and footers:** Header & Footer, Page Number ▾.

### References

- **Table of contents:** Table of Contents, Insert AI Directory, Update Table, Table of Contents Levels ▾.
- **Footnotes:** Insert Footnote, Previous Footnote, Next Footnote, Insert Endnote, Previous Endnote, Next Endnote, Footnote/Endnote Separator ▾.
- **Citations:** Citations ▾, Literature Library.
- **Captions:** Captions, Insert Table of Figures, Cross-reference.
- **Index:** Mark Entry, Insert Index, Update Index.
- **Mail merge:** Mail Merge.

### Review

- **Proofing:** AI Read Aloud ▾, AI Spell Check ▾, Compare ▾, Word Count, Thesaurus.
- **Comments:** New Comment, Delete ▾, Previous Comment, Next Comment.
- **Tracking:** Track Changes ▾, Final Showing Markup ▾, Show Markup ▾, Review ▾.
- **Changes:** Accept ▾, Reject ▾, Previous Change, Next Change.
- **Draw:** Draw.
- **Translation:** Select & Translate, Parallel Translate.
- **Protection:** Restrict Editing.

### View

- **Document views:** Full Screen Mode, Read Mode, Page Layout, Outline, Web Layout.
- **Navigation:** Navigation Pane ▾.
- **Show:** Ruler, Markers, Table Gridlines, Task Pane, Gridlines.
- **Zoom:** Zoom, 100%, Page Width, Single Page, Multiple Pages.
- **Eye protection:** Eye Protection Mode.
- **Window:** Arrange All, New Window, Split Window ▾, View Side by Side, Synchronous Scrolling, Reset Position.

### Tools

- **Macros:** Run Macro, Macro Security.
- **Add-ins:** Add-ins, COM Add-ins, Adigun Add-ins, Development Tools.

### Premium

- **Conversion:** Export to Image ▾, Image to Text ▾, Export to PDF, Screenshot and OCR ▾, Output Conversion ▾, Screen Recorder.
- **Writing:** Smart Create, Smart Edit ▾, Continue Writing, Rewrite, Expand, Shorten, Polish ▾, AI Formatting ▾.
- **Proofing:** AI Spell Check, AI Proofing, Refine.
- **Assistant:** Academic Assistant, Parallel Translate, AI Generate Slides, AI Contract Review.
- **More tools:** Tools ▾.

### Adigun AI

- **Writing:** Smart Create, Smart Edit ▾, Continue Writing, Rewrite, Expand, Shorten, Polish ▾, Co-Writing.
- **Proofing:** AI Spell Check, AI Proofing, Refine, AI Formatting ▾.
- **Document assistant:** Parallel Translate, Chat Doc, Summarize.
- **Generation:** Generate Slides from Doc, Generate contract, AI Contract Review.
- **Academic:** Academic Assistant.
- **History and settings:** Chat History, Settings.

## Nested evidence and unresolved reference gaps

`▾` records a visible dropdown affordance. A dropdown with no catalog children has an unresolved screenshot-unseen menu, not an empty verified menu. Do not invent its contents or count the parent button as completed behavior. Root adapters must provide the real control/dialog or report the unsupported feature honestly.

- **Paste:** Keep Source, Merge Formatting, Keep Text Only. Source: existing `DocsCaseControl` / `docs-case`, `DocsSelectControl` / `docs-selection`, `DocsSpacingControl` or `DocsPasteControl`.
- **Font Family:** Calibri, Arial, Times New Roman, Inter. Source: original supplied `workspaces.txt` Docs specification.
- **Font Size:** 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72. Source: original supplied `workspaces.txt` Docs specification.
- **Change Case:** Sentence case, lowercase, UPPERCASE, Capitalize Each Word, tOGGLE cASE. Source: existing `DocsCaseControl` / `docs-case`, `DocsSelectControl` / `docs-selection`, `DocsSpacingControl` or `DocsPasteControl`.
- **Find and Replace:** Find, Replace. Source: original supplied `workspaces.txt` Docs specification.
- **Select:** Select All, Select Current Paragraph, Select Current Table, Clear Selection. Source: existing `DocsCaseControl` / `docs-case`, `DocsSelectControl` / `docs-selection`, `DocsSpacingControl` or `DocsPasteControl`.
- **Styles Gallery:** Normal, No Spacing, Heading 1, Heading 2, Heading 3, Title, Subtitle. Source: original supplied `workspaces.txt` Docs specification.
- **Margins:** Normal, Narrow, Moderate, Wide. Source: original supplied `workspaces.txt` Docs specification.
- **Orientation:** Portrait, Landscape. Source: original supplied `workspaces.txt` Docs specification.
- **Size:** A4, Letter, A3. Source: original supplied `workspaces.txt` Docs specification.
- **Columns:** One, Two, Three. Source: original supplied `workspaces.txt` Docs specification.
- **Shapes:** Lines, Rectangles, Arrows, Callouts. Source: original supplied `workspaces.txt` Docs specification.
- **Line & Paragraph Spacing:** 1, 1.15, 1.5, 2, 2.5, 3, Custom multiple, Before (pt), After (pt), Apply spacing, Use style defaults. Source: existing `DocsCaseControl` / `docs-case`, `DocsSelectControl` / `docs-selection`, `DocsSpacingControl` or `DocsPasteControl`.
- **Table:** Table grid (1–10 columns × 1–8 rows). Source: original supplied `workspaces.txt` Docs specification.

Screenshot labels supersede abbreviated original tab lists: Tools and Premium stay present. Original specification additionally requires Subscript and Multilevel List in Home and Add Text in References; these are not confidently visible in the supplied crop and remain additional specification requirements, not screenshot-verified controls. The visible styles include Normal and Heading 1; full supplied style gallery includes seven choices.

Unlabelled screenshot glyphs explicitly marked “unverified tooltip” require an authoritative tooltip/full-resolution reference before asserting their exact meaning. Distributed Alignment and previous/next comment/change icons are interpreted by familiar glyphs, not observed tooltips. Group order reproduces screenshot reading order; small controls arranged vertically need renderer stacking for geometric parity.

Screenshot disabled examples include Drop Cap, Delete Section, Footnote/Endnote Separator, Update Index, comment navigation/delete, side-by-side window tools, Run Macro and Macro Security. These are selection/state examples, not grounds to permanently disable requirements. Catalog intentionally leaves enabled state to current editor capabilities.

AI, OCR, translation, screen recording, conversion, macro security, COM/add-in hosting, document restrictions and premium commands require genuine engines/services and configuration. This catalog makes no subscription, provider, functionality, official-reference research or deployed-completion claim.

Shared chrome separately requires File, AutoSave, Save, Print/print preview, Undo/Redo, Not uploaded and Share. One unlabeled quick-access glyph is ambiguous and not asserted. File menu source: workspaces.txt:20–21: New → Docs/Sheets/Slides/PDF; Open; Save; Save As; Export to PDF; Export to Picture; Print; Document Encryption; Options; Close Tab.

## Integrated written additions

The runtime catalog additionally places **Subscript** in Home → Font, **Multilevel List** in Home → Paragraph, and **Add Text** in References → Table of contents. These three original written-specification requirements are not counted as screenshot-verified controls. The screenshot/source-known baseline remains **273 placements** (206 visible plus 67 known nested); the integrated catalog contains **276 placements** (209 visible plus 67 known nested). Runtime per-tab visible counts are Home 48, Insert 25, Page Layout 22, References 21, Review 21, View 23, Tools 6, Premium 22, Adigun AI 21. Counts are calculated after all three additions are present in the literal catalog. `docsRibbonCommand` searches them naturally.
