# XLSX inert workbook-protection metadata

This separate laptop-open compatibility increment accepts an absent marker or **one inert main-namespace workbookProtection marker**. The original independently authored openpyxl V1 fixture contains `<workbookProtection/>` with no lock flags, credentials or children; the previous loader rejected it solely because the marker existed. This does not implement protected-workbook editing, password handling, unlocking or decryption. The IF runtime is unchanged.

## Strict accepted profile

- The marker must be one direct child of the SpreadsheetML workbook with the exact standard local name and namespace. Duplicate, nested, foreign-namespace and case lookalikes reject.
- Only unqualified lockStructure, lockWindows and lockRevision attributes are allowed, and each must be absent or exactly XML-boolean false (`0` or `false`, after XML whitespace normalization). Unknown, empty, malformed, uppercase or true values do not silently become false. The existing permissive boolean helper is not reused.
- Every password, character-set, algorithm, hash, salt, spin-count or unknown security attribute rejects, even if empty or lock flags are false. Namespaced security attributes reject.
- XMLNS declarations are structural syntax and are not mistaken for security attributes. The actual marker namespace is separately checked, so foreign default-namespace rebinding still rejects. An otherwise unused namespace declaration cannot activate a lock or authorize a prefixed security attribute.
- Only XML-whitespace text is allowed inside the marker. Element children, comments, CDATA, processing instructions and non-whitespace content remain outside this narrow profile.

Existing fileSharing/read-only-reservation, worksheet-protection, manual-calculation, macro/signature, external/dynamic workbook and package guards are retained. Native model, source/history/publisher, account and task protocols are not widened. Source XLSX bytes remain retained exactly. Edited export may omit inert metadata because there is no active protection to preserve; it never strips an accepted active lock or credential.

## Original evidence

`tests/fixtures/independent-inert-protection.xlsx` is a byte-for-byte copy of the advisory IF audit's original V1 synthetic input, authored with openpyxl. SHA-256: `a1cd19984c854ac9eae131afeb30e2a4b16d67d59c001b57416211a71e616d9b`. The original failed loader log and input remain in `/tmp/adigun-if-oracle-20261213-w04c25ys/`; the advisory calculation audit and its independently recalculated outputs are separate. The fixture includes typed numeric-looking text, booleans, literal/blank values, uncached raw formulas and two worksheets. No oracle output or fabricated formula cache was supplied as this input.

## Validation and root handoff

Twenty related unit tests passed: eight new grouped real-XLSX/security/namespace/history tests plus existing XLSX, workbook and cache-publication regressions. The new groups include all allowed false flags, strict lexical cases, known credentials even empty, unknown/namespaced attributes, duplicate/lookalike/nested nodes, child content, unchanged fileSharing/worksheet rejection, real native/XLSX validation, original source bytes and value Undo. `tsc -b ui-rebuild` passed. The first history integration assertion exposed only the existing empty-cache-map prototype difference after value Undo; comparing the fully normalized validated workbook retains exact semantic metadata checks. No runtime history behavior was changed.

No full build, browser or actual browser-download reader execution has been performed by this module agent. Root owns scheduling and publication. Prepared candidates:

- `browser-xlsx-inert-protection.mjs`: real laptop file-input rejection of ten active/unknown metadata variants while preserving an unsaved unrelated document, tabs, persisted copy and chronological Undo. It then opens original V1 and explicit-false files, edits typed values, uses actual Undo/Redo/native/XLSX downloads and fresh reopen, verifies original downloads byte-for-byte and avoids synthetic caches. It waits for each actual input handler to complete rather than reusing a stale toast.
- `SHEETS_INERT_PROTECTION_ACCOUNT_REQUIRED=1` serves the compiled build through the local native account fixture and requires a genuine guest lease. It does not simulate a live account/provider or send verification emails. Existing main/account/source-cancellation regressions remain root's responsibility; no new account engine is claimed.
- `validate-xlsx-inert-protection.py`: openpyxl and raw package XML independently inspect actual browser outputs, inactive original/false metadata, omitted inert export marker, types/formulas/format codes, exact native source bytes/history and absent invented caches.

Root must add package/workflow execution, run a production build and these real browser/readers plus relevant existing regressions, then use normal checked serial publication and exact live verification. The compatibility fix stays separate from IF release510. AI/Tools remain paused; no paid services, billing changes or check bypasses are introduced.
