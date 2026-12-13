# Project development brief

Maintain AdigunFreeDocEditor's current production baseline: one shared React workspace with Docs, Sheets, Slides and PDF editors, common tabs, account controls and supported local file workflows. Keep the corporate branding and existing functional APIs. Do not reintroduce retired interfaces or personal sample documents.

Fresh workspaces must be empty. Preserve encrypted account-scoped persistence, memory-only member keys, explicit file import and owner-boundary cleanup. Legacy browser records must remain untouched and must not be automatically attributed to a signed-in member.

Treat DOCX, XLSX, PPTX and PDF support as explicit compatibility subsets. Preserve original source bytes where applicable, distinguish originals from edited exports, and test supported edits/save/reopen behavior. Never disguise JSON as an Office file or claim that a visible menu proves a working feature.

AI development and further standalone Tools development are paused. Existing configuration-dependent cloud/account APIs must remain functional; do not fabricate provider connectivity or success.

Use existing lockfiles, checks and the Cloudflare Worker deployment path. Work within free services and the owner's private-repository requirement. Report measured verification and remaining limitations. Keep documentation concise and current; do not claim full parity, universal format fidelity or zero defects.
