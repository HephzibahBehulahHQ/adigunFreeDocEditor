# Docs named styles increment

The Home ribbon offers Normal, No Spacing, Heading 1, Heading 2, Heading 3, Title and Subtitle. Each applies persisted paragraph metadata, reports the current or mixed selection, preserves inline formatting and supports per-document undo/redo. Keyboard arrows move focus between cards; activating a card applies it. Ctrl+Alt+0/1/2/3 applies Normal or Heading 1–3.

Heading styles feed the real outline. Title and Subtitle do not become outline entries. List-item headings retain the list and expose accessible heading semantics when the schema requires a paragraph. Table-cell styling stays scoped to the selected cell. Converting multiline code to a paragraph style retains lines and maps the caret into the resulting paragraphs. Existing imported Heading 4–6 remain in the outline. Clear formatting removes named-style metadata.

Verification: TypeScript/Vite build, seven model tests, 34 editor tests and the compiled-UI DOM workflow pass. Tests cover all seven native round trips, selection preservation, mixed selections, history, lists, tables, code conversion, shortcuts, outline levels, invalid styles, keyboard gallery navigation and saved-document reopening.

These are current-theme style defaults, not verified WPS typography metrics. Direct inline formatting is retained and can override a style default. Browser layout, screenshots, exact reference geometry and browser feature interaction remain unverified because browser control tooling is unavailable. This increment does not implement Office binary formats or complete the Docs module.
