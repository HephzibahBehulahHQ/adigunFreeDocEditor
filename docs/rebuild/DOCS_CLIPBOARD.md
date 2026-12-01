# Docs clipboard increment

Paste now has Keep Source, Merge Formatting and Keep Text Only actions. Keep Source accepts sanitised HTML through the structured editor schema. Merge Formatting removes source typography, paragraph style metadata and highlights, retains semantic emphasis/structure and applies the destination inline text-style mark. Keep Text Only inserts literal text and line breaks; HTML-only providers are converted to safe text. Clipboard input remains limited to the supported Docs schema, not complete Office clipboard fidelity.

Copy serializes the actual structured selection to text/html and text/plain. Cut deletes only after the clipboard write succeeds. Where rich clipboard writing is unavailable, the text fallback is explicitly reported; an image-only selection cannot be cut through that fallback. Denied permissions and missing APIs report actionable errors. Pending cut/paste cancels if the document or selection changes. Clipboard operations preserve history and supported native save/reopen.

The split menu supports arrow/Home/End focus, Escape and outside-pointer dismissal. Native Ctrl+C/X/V remain handled by the editor/browser. Format Painter is tracked separately in DOCS_FORMAT_PAINTER.md and is not included in this clipboard feature claim.

Verification: build; seven model tests; 48 editor tests; compiled UI copy, paste menu keyboard/Escape, literal-text insertion and undo. Clipboard API responses and permissions are mocked in logical tests. Actual OS clipboard prompts, cross-application pastes and visual geometry require browser tooling and remain unverified. Native JSON/HTML compatibility is not DOCX compatibility.
