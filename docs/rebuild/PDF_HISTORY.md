# PDF page history

PDF toolbar Undo/Redo and Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl/Cmd+Y now restore real PDF binary snapshots for the implemented blank-page insertion, deletion and quarter-turn rotation commands. Each open PDF has its own history and selected-page positions. Navigation alone creates no edit. History is session-only and is released on close/discard; native files contain the actual current PDF source, not a history stack.

Manual Save and local AutoSave retain usable undo history. Undoing away from the saved binary marks the PDF unsaved; returning to its saved binary clears the indicator regardless of view-only page selection. Busy page edits disable toolbar history and block global history shortcuts. Text-field shortcuts remain native. Abandoned asynchronous edits cannot replace a closed/switched document or apply stale results.

History is bounded to 30 edits and a conservative 64 MiB retained-payload budget per document. Older snapshots are evicted as needed; a transaction that cannot preserve even one undo is rejected before replacing the current PDF. These limits are payload estimates, not an exact browser heap measurement. Existing 8 MiB / 200-page PDF limits remain.

Validation uses actual PDF bytes: eight history-engine tests; five component lifecycle tests with the genuine PDF editing engine; Chromium page editing, toolbar/keyboard undo, exact-byte comparisons, save/AutoSave, separate-document isolation, discard/reopen and native/PDF downloads; independent pypdf checks of page counts, deletion restoration, text, rotation and native/export byte agreement. The existing 107-placement PDF catalog/browser workflow also passes without menu removal.

This increment does not implement PDF text editing, annotations, forms, signatures, redaction or encryption, and does not establish exact WPS parity. AI work remains paused. It depends on pending ribbon and local-AutoSave changes and is not live while the free GitHub publication gate is blocked.
