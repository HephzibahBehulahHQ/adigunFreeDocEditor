# Discrete Docs action history

Regression checks reproduced following-typing grouping in named styles, paragraph spacing, Replace All and both paste paths. A shared helper now closes the history group before and after each supported discrete action. The boundaries contain metadata only: they neither change saved document content nor create their own undo entries. Native keyboard typing retains the editor's normal grouping.

The helper covers named styles, Format Painter, paragraph spacing, replacement, rich/plain paste, Cut and Change Case. Cut still waits for successful clipboard writing and validates its original document/selection before deleting. Existing formatting, persistence and history navigation remain in place. This does not claim exhaustive history parity for every ribbon command or future module.

Verification: build; seven model tests; 97 editor tests; compiled UI workflow. Matrix tests require the action to change the document, then verify undo restores the action result, the previous typing and the original document in separate steps. Cut and Change Case also have following-typing checks. The compiled UI Replace All workflow types afterward and undoes both separately. Existing save/reopen, read-only and clipboard failure checks still pass. Actual browser/reference verification remains open.
