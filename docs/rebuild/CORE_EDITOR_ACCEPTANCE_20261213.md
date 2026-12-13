# Core editor acceptance inventory — 2026-12-13

The active goal is functional Docs, Sheets, Slides and PDF following the supplied WPS references, with Adigun branding. Acceptance is open. Visible menus, disabled settings and successful publication do not establish complete processing or full WPS parity. AI and further standalone Tools remain paused.

## Source inventory and interpretation

The developer command matrices are source snapshots, not a current audited count of every working WPS feature. Their rows include menu placements and bounded/partial commands; they cannot be added together as unique functioning features. Later bounded improvements are recorded separately in supplemental profiles and the append-only live release registry. Keep those distinctions when updating acceptance.

| Matrix | Recorded rows | Working labels | Partial labels | Unavailable labels |
| --- | ---: | ---: | ---: | ---: |
| [Docs](DOCS_COMMAND_STATUS.json) | 276 | 101 | 12 | 163 |
| [Sheets](SHEETS_COMMAND_STATUS.json) | 448 | 4 | 170 | 274 |
| [Slides](SLIDES_COMMAND_STATUS.json) | 301 | 62 | 44 | 195 |
| [PDF](PDF_COMMAND_STATUS.json) | 124 | 46 | 17 | 61 |

These counts were read from the combined candidate's actual JSON rows. A legacy label is not fresh acceptance evidence. Exact interface/reference comparison and each command's implementation, persistence, history and delivery must still be checked individually. Do not promote an entire partial command when only one profile is delivered.

## Current delivery checkpoint

| Increment | Evidence and state | Practical limits |
| --- | --- | --- |
| Docs Font settings | PR500 / `452251a2d24f2d6777633257618fedede09e31d3`: published; actual-origin native/DOCX save/reopen and independent python-docx passed | Changed selected-text family, half-point size and RGB color; other Font fields are outside this Apply profile |
| Sheets format/cache preservation | PR501 / `0560a23d0ce7975e5b7b3277e79f24956cf4486e`: published; actual-origin XLSX/native checks and independent openpyxl passed | Value/type edits still invalidate formula caches; retained cached results are not a complete calculation engine |
| PDF sticky-note movement | PR502 / `c49dba263fda600902329a8c3516d80fd9187694`: published; actual-origin pointer/keyboard/history/save/reopen and independent pypdf passed | Supported same-page standard indirect Text notes only; no cross-page movement or resizing |
| Slides Font settings | PR503 / `bd7966228ae3f90437257618712c70f24733952d`: published; actual-origin Font Apply/history/native/PPTX roundtrips and independent python-pptx passed | Existing four families/four styles, size and RGB color on selected text; full Font processing remains open |
| Docs Paragraph settings | PR504 / `0e51d7e4e0b20ce4f2320da6c5f0427324b6d7d1`: published; actual Paragraph/history/native/DOCX checks and independent python-docx passed | Alignment and multiple line spacing only; Before/After line units, indentation and pagination remain outside this dialog's Apply |
| Sheets Format Cells | PR505 / `7381efa87708f02b4bd3e1b38a075f0c77729288`: published; actual Font/Fill/history/native/XLSX checks and independent openpyxl passed | Font and solid Fill/No Fill only; other dialog categories remain disabled |
| Slides Paragraph settings | PR506 / `c1aff051ed60be4b914ddd6bf3b8e076684acf88`: published; actual alignment/history/native/PPTX checks and independent python-pptx passed | Alignment only; spacing/indentation/direction require schema/import/export work |

Every published Dec13 increment above passed strict root/rebuild/classic, eight PDF runtime and six exact build-asset checks. Actual-origin browser responses were forwarded unchanged through curl with normal TLS verification because Cloud Chromium lacked the environment proxy CA; browser-native certificate trust is not claimed. Account expiry/password/OTP regressions use local native Worker fixtures, not production registration emails. See [live release registry](LIVE_RELEASES.json) and permanent PR delivery records for precise release evidence.

Later [Sheets supplemental profiles](SHEETS_SUPPLEMENTAL_PROFILES.json) record its delivered Font/Fill subset without rewriting the historical placed-command inventory. Other products retain their bounded supplemental profiles in the linked matrices.

## File operations and external prerequisites

[File workflow status](FILE_WORKFLOW_STATUS.md) distinguishes supported real DOCX/XLSX/PPTX/PDF opening, edited exports, native project storage and retained originals from incomplete format fidelity. Original downloads must remain distinct from edited exports. Retain original bytes and truthful compatibility information wherever the editable conversion is partial.

Local chooser/download and supported OS filesystem access are separate from direct online provider integration. A locally synced folder does not prove Google Drive/Dropbox/OneDrive authentication or synchronization. Direct provider consent and online open/save require real configured provider applications and their own verified workflows. No open-source picker can replace missing provider OAuth configuration or justify a fake connection. Continue independent editor work while those external prerequisites remain unresolved.

## Next acceptance gate

The primary agent serializes publication: PR500–506 are verified live; publish these evidence records and continue the remaining conventional command backlog after all current-head checks succeed and the merge tree matches tested source. Update this checkpoint and supplemental delivery evidence only after each genuine live verification. Preserve existing account leases, latest-context/task guards, history, files and source bytes. Do not bypass checks, enable paid services or change billing/visibility. Continue the remaining conventional command backlog after the release queue is delivered; this checkpoint does not close the global goal.
