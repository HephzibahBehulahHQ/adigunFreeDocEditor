# Docs paragraph shading increment

The paragraph group offers a Shading selector with No colour, six palette choices and the actual imported/custom colour when applicable. A custom CSS-colour field accepts named colours, hex and browser-supported colour functions. Invalid inputs, CSS-wide inheritance keywords and unresolved variables cannot be applied through this control. Invalid input reports an inline error and leaves content untouched. Existing unsupported imported colour values are preserved and displayed as custom values rather than silently replaced.

Shading applies to whole selected paragraphs/headings; a caret affects its paragraph. Mixed selections show Mixed. Lists and table-cell paragraphs retain their structure; adjacent unselected cells remain unchanged. This is paragraph fill, not whole table-cell fill. Inline highlights and text background runs remain independent. Font/marks/text and selection remain intact. Format Painter copies shading; Clear Formatting removes it. No colour resets it. History isolates changes from adjacent typing, and supported native HTML save/reopen retains the fill.

The six palette choices are explicit supported settings; the supplied specification does not enumerate its Shading palette. Exact WPS palette/layout, gradients/patterns, browser rendering and Office-file fidelity are not claimed. Equivalent differently encoded imported colour names may be shown as distinct/mixed values.

Verification: build; seven model tests; 111 editor tests; compiled UI palette/custom/invalid/reset/undo workflow. Engine checks cover untouched blocks/cells, mixed selections, native reopen, highlights, history, read-only/code safeguards and painter/clear formatting. Actual browser/reference and visual geometry checks remain open.
