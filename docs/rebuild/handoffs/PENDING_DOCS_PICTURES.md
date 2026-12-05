# Unfinished Docs picture workflow — excluded from current deployment

The owner redirected work to merging and deploying verified PRs451–455. This branch preserves unfinished local Picture work separately and must not be merged as part of that release.

New docs-picture.ts/file modules and their11 tests pass. Initial TypeScript/Vite build passed before the latest chooser-origin correction. The first browser run used that older dist and failed the new before-onChange tab-switch scenario. Current source retains the captured chooser target across tab changes, and registers native input cancel via addEventListener (React input onCancel was not a supported type). Those final changes still need a clean build and actual browser rerun.

Next: coordinated build; node ui-rebuild/tests/browser-docs-pictures.mjs; independent native/DOCX reader; regression/menu checks; complete ledger/docs and wire tests into workflows before a separate PR. Do not count this as tested or live. Do not include these files when verifying production455 assets. AI remains paused and GitHub Free/no-spending applies.
