# Docs paragraph borders increment

The paragraph group has Borders actions for All, None, Top, Bottom, Left and Right. New-border settings support 0.25–12 points, solid/dashed/dotted/double styles and validated CSS colours. Settings describe the next border application; the current selection's active edges or Mixed state are shown separately. Applying one edge preserves existing other edges. No Borders clears all four. Invalid settings leave content unchanged and report an inline error.

Borders act on whole selected paragraphs/headings, including list and table-cell paragraphs. They preserve text, marks, selection and surrounding table structure. This is paragraph CSS, not table-cell borders or page borders. Imported physical edge/shorthand CSS borders are retained in supported native HTML save/reopen. Format Painter copies the edge attributes; Clear Formatting removes them. Each application isolates history from adjacent typing. Read-only and unsupported code blocks reject writes.

The specification names Borders but does not enumerate its submenu or settings. Exact reference menu/presets, joined adjacent-paragraph borders, diagonal/inside lines, page/table/object border tools and geometric/pagination parity remain unverified or outside this increment. Fractional/double line rendering follows browser CSS and has not been visually compared.

Verification: build; seven model tests; 118 editor tests; compiled UI invalid settings, bottom-border application, current-edge summary, reset and undo workflow. Engine checks cover existing-edge preservation, mixed selections, native reopen, table neighbours, painter/clear formatting and history. Actual browser/reference and geometry checks remain open.
