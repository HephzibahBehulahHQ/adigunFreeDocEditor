# Editable worksheet cell formatting

Sheets Home now applies bold, italic, underline, supported font family/size, text color, fill, horizontal alignment and supported number formats to the selected A1–Z100 rectangle. The active cell supplies toolbar state. Explicit false/default values are preserved, so normal weight or black text can override inherited example-row styling. Native color controls retain the familiar icon/color-bar presentation and the catalog dropdowns remain inspectable.

Number formats are General, Number, Currency (USD/en-US) and Percentage, with bounded 0–10 decimal places. They format the calculated display result; cell text, formulas, formula bar, selection aggregates and CSV remain raw. Editing uses the raw value. This does not claim Date, Accounting or XLSX format interoperability.

The optional Sheets-only native `cellFormats` map is strictly validated. Legacy files without it remain accepted. Unsupported addresses, invalid properties and metadata on another document kind are rejected before import. Formatting does not add HTML/CSS strings or executable native data.

Cell and format edits share one bounded chronological undo/redo history. Value edits preserve presentation, formatting preserves raw values, and format changes break typing groups. Save/AutoSave preserve history and store both kinds of data; returning to the saved cells/formats clears dirty state. New native opening and browser reload preserve formats and start fresh session histories. Filter-hidden range refusal remains consistent with existing cell operations.

Current scope is address-anchored presentation. Moving/copying styles with Sort/Fill/clipboard records, format-only paste, conditional formatting, borders, row autofit and XLSX import/export remain unfinished. CSV intentionally omits styles; editable native Save As retains them. Font sizes can exceed the existing fixed row height; automatic row sizing is outside this increment. Full WPS parity remains unfinished.

Local validation covers seven formatting-engine tests, twelve history tests, four native-model tests and seven catalog/routing tests; actual Chromium formatting, raw formula/display separation, nine formatting/save/history/isolation scenarios; existing 263-placement Sheets menu workflow; Home/Insert geometry at 2027/1440/1024 pixels; independent JSON/CSV readers for real downloaded artifacts. The final regression outcome is recorded in the pull request. Build and DOM-regression reads are serialized to keep generated artifacts stable.

AI and additional standalone Tools remain paused. This increment depends on pending core-editor PRs and is not merged or live while the free GitHub publication gate is blocked. No paid runners or billing settings are changed.

Review corrected No Fill to remove the direct fill override while White remains explicit. Browser checks cover inherited-background restoration and undo/redo. Regression coverage also verifies that undoing to the saved cells/formats closes cleanly, while a genuinely unsaved edit still needs explicit discard.
