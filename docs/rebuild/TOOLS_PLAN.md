# Additional Tools suite — owner-approved scope

The owner confirmed this is an ADDITION to the current fresh rebuild. Extend its existing shell, editors, shared tabs and account connection with new modules. The original owner attachment is preserved verbatim in specifications/tools.txt; its clean-slate wording means no old-website UI/code copying into these modules, not another application restart. Keep AdigunFreeDocEditor branding wherever the attachment says WPS.

## Required modules

| Category | Tools |
| --- | --- |
| PDF & Format Conversion | Convert; PDF to Word / Excel / PPT; Image to Text (OCR); Markdown & HTML Studio |
| PDF Organization & Optimization | Merge; Split & Extract Pages; Compress; Watermark & Page Numbers |
| Security, Archives & Data Utilities | Unzip & Archive Manager; Protect & Unlock PDF; e-Sign & Stamp; Compare Documents |
| AI & Productivity Utilities | Translate; Screen Recorder & Screenshot; QR & Barcode Generator; Batch Rename & Metadata Cleaner |

## Shared acceptance

Tools goes directly below PDF and above AI Slides in the 56px rail. It opens a Hub and expands/focuses a Tools accordion in the 210px secondary sidebar. Four collapsible categories expose the specified tool rows. Functional tools launch into the existing top strip, preserve independent input/settings/results across tab switches, and close without silently losing pending work. Existing document tabs and Home remain usable. A shared tab model must distinguish document and tool workspaces without treating tool binaries as ordinary document-library records.

Use the specified 36px top strip, 48px tool header, 300px settings panel, WPS-style dropzone/queue/cards, related-tool controls and result actions. Support real uploaded files and valid generated/shipped samples, bounded parsing, cancellable/stale-operation-safe state, previews, ordering, settings and real downloads. Progress must reflect measured work; indeterminate processing is preferable to a fabricated percentage. Show actual output sizes and savings only after processing. Only supported outputs may open in an actual connected editor; unsupported handoff must not pretend to succeed.

A tool is not functional merely because its menu or tab is rendered. Pending modules remain explicitly pending in requirements.jsonl. Navigation/foundation delivery must not be reported as completion of the 16 tools. Prefer noninteractive pending labels to empty clickable workspaces. Deliver each functional increment in a small tested PR, merge and deploy it, then verify the exact main-site release and assets. Full suite parity remains open until all acceptance gates pass.

## Technical acceptance that needs explicit implementation

- Universal/PDF-to-Office conversion needs a declared pair-by-pair support matrix, structural/layout limits, valid output packages and independent reader round trips. The attachment lists a separate PDF-to-Office menu but omits its detailed sixteenth functional section; retain it as a required module rather than silently dropping it.
- Translation requires a real service or a supported on-device model. OCR needs a real recognition engine and language assets. Record chosen configuration/model and limits. Client-side processing does not justify simulated translated or recognized text.
- Protect PDF requires genuine password encryption and an implementation that can verify opening/decryption independently. Metadata or a cosmetic password wrapper is not PDF protection. Permission flags are not a guarantee of enforced DRM. Authorized unlocking must use a supported actual implementation.
- Screen capture needs browser permission and capability detection. Canvas cannot silently capture arbitrary screens/windows as a fallback. Bound recording resources and finalize real PNG/WebM outputs.
- QR and barcode support needs declared encodings/symbologies and independent decode checks. The attachment details QR inputs but leaves linear barcode types unspecified; track that gap.
- Visible signatures/stamps are distinct from cryptographic digital signatures. Metadata removal must declare supported formats and fields; do not claim exhaustive privacy cleanup without evidence.
- Archive support needs explicit entry/input/expanded limits, path/duplicate/CRC checks, supported ZIP methods and safe escaped previews. Never execute archive HTML/scripts during preview.

## First implementation slices

1. Shared Tools catalog, rail/sidebar/Hub integration and independent tool tabs, delivered with a real archive module rather than empty tool screens.
2. Archive creation/extraction, folder listing, individual/all downloads, real sample ZIP, supported previews/editor handoff, state/close/refusal tests and independent ZIP reader validation.
3. Text comparison and Markdown/HTML workflows, then PDF/file-processing modules and configured capture/OCR/translation work in small functional increments. This ordering is an implementation plan, not permission to omit any module.

## Current evidence

The preceding account release is already merged as 014c6f89b192ab34cf15d38f74bd9cdaf74aa7b7 and deployed through successful Cloudflare run 46701432521. Independent release/entry/JS/CSS/capability checks confirmed both the main entry and workspace-accounts code. Protocol/UI tests use mocked transport; real authorized-account mailbox sign-in/register/reset acceptance remains unverified. Archive Manager and Compare Documents are deployed; Markdown & HTML Studio is deployed from PR #425 with exact main/rebuild asset verification. Batch Rename & PNG Metadata Cleaner is deployed from PR #427 with successful CI, browser/independent-reader checks and exact main/rebuild asset verification. Twelve modules remain planned. Chromium now verifies specific Studio interaction and geometry flows (see BROWSER_VERIFICATION.md); exact WPS visual acceptance remains open.
