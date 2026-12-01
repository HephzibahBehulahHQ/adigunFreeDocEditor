# Docs selection increment

The Home Editing group has a real Select dropdown: Select All, Select Current Paragraph, Select Current Table and Clear Selection. All uses a whole-document selection, including images and tables. Paragraph selection stays in its current text block, including a table-cell paragraph. Table selection uses actual cell selection and supports merged-cell maps. Unsupported context options are disabled. Selection works in read-only documents and does not change saved content or add undo entries. Clear Selection requires a valid nearby text caret.

The specification names the dropdown but does not enumerate its submenu. These supported options are explicit implementation scope; exact reference submenu parity and additional object-selection modes remain open.

A regression showed the previous trailing-node plugin could append a saved empty paragraph after a table on a selection or search transaction. The new trailing-paragraph guard runs only for actual editable content changes, and skips history replay. Real edits can still add a caret paragraph after a block object; undo restores the exact original table-ending import. Selection, search and read-only actions do not append it.

Verification: build; seven model tests; 104 editor tests; compiled UI Select paragraph/all/clear and unchanged content checks. Engine checks cover images/tables, merged cells, read-only/unsupported contexts, metadata-only transactions and edit/undo/redo fidelity. Actual browser/reference and geometry checks remain unverified.
