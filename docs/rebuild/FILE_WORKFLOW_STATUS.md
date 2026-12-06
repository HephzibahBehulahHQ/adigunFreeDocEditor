# File-workflow delivery and remaining integration

The global goal remains active: real opening, editing and saving across Docs, Sheets, Slides and PDF, including the requested local/cloud workflows and WPS interface target. The following bounded releases do not establish full suite/format parity.

## Verified file releases

| Product | Source commit / PR | Verified profile |
| --- | --- | --- |
| Slides | `9ac90682827e2c36c28971e5afc6cba1ac2a0c2b` / PR478 | Local PPTX chooser, supported editable scene and geometry/media, native save/reopen, edited PowerPoint download/independent reader, separate byte-identical original download |
| Docs | `9f4c265718724643fd12daaab42a918e81435e8c` / PR479 | Local DOCX opening, supported text/formatting/PNG/table/anchor content, edit history, native and edited DOCX download/reopen, retained and separately downloadable original |
| Sheets | `74456d886c1c190b0a9633a80bad39b9b6f3673d` / PR481 | Local XLSX chooser with worksheets/active tab/typed cells/formulas/direct formats, typed recalculation/cache invalidation/history, native/XLSX downloads, native reopen and exact original bytes |

Exact workflow links, production asset SHA256 values and evidence limits are in LIVE_RELEASES.json. The separate live browser checks exercised actual published runtime responses through the unchanged-origin curl forwarder using normal TLS certificate verification. The Cloud Chromium proxy-CA mismatch is not a claim that native Chromium certificate trust was verified in that environment. Existing PDF profiles remain governed by their earlier release evidence; this update adds no new PDF-provider publication claim.

## OS files and synced folders — implemented, not yet deployed

PR482 contains the OS file workflow and a synced-folder alternative. At this checkpoint it is pending CI/publication. The latest root fix `ba6ce0f` addresses native Ctrl+Z while a modal is open; its targeted regression passed, but that is not deployment verification. No PR482 release is added to the verified registry.

The implementation uses actual OS/browser file-system access where supported, with user file selection and permissions. Selecting a Dropbox/OneDrive/Google Drive/other locally synced folder is ordinary local file access to that folder. Synchronization belongs to the provider's separate desktop client; the web application does not thereby establish, initiate or verify cloud synchronization. OS access, synced-folder storage and direct online-provider integration must remain distinct claims.

## Direct cloud accounts — still separate work

Direct Dropbox/OneDrive/Google Drive/other provider accounts are not connected by these verified releases. A local synced-folder choice is not direct account access, account synchronization or API integration. The separate online Google application-ID/configuration requirement is not satisfied by opening an OS picker. Provider-specific authentication, permissions, online open/save behavior and error handling need their own real implementation and evidence; no simulated login or cloud-save success is acceptable.

## Continuing limits

Original source bytes are retained separately because edited export covers a supported subset. Original download must not be presented as an edited export. Browser storage quota failure must leave the open project intact and permit genuine file download. Unknown source controls, unsupported format features and complete WPS behavior remain active work. Only root coordinates merge/publication and promotes a release after its own production evidence passes.
