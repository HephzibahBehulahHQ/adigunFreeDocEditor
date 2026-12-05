# Prepared conventional editor engines — not integrated or delivered

These isolated modules are preserved for later non-AI work. They are not imported by the editor runtime, not merged into production, and not completed end-user features. The owner's interface-first, AI-paused and GitHub Free/no-spending rules remain in force.

- `pdf-history.ts`: bounded immutable binary PDF page-edit snapshots, page selection, undo/redo, no-op/branch safety and disposal. Root integration must distinguish source replacement from edits, preserve structural PDF parsing, synchronize per-document history/view state and correctly reconcile saved dirty state.
- `slides-shape-clipboard.ts`: strict bounded shape payload parsing plus immutable copy/cut/paste plans, fresh IDs and group clamping. Runtime integration must use genuine clipboard APIs, stale-document/selection guards and one real history transaction; cut must apply only after a successful clipboard write.
- `sheets-format.ts`: bounded per-cell native font/alignment/number metadata, immutable range patches and deterministic numeric display. It still needs model/native-file validation, editing/history/persistence, rendering and actual ribbon integration. Raw formulas must remain unchanged.

Each module has isolated tests. No AI feature or service work is included. Do not describe this branch as a working editor release.
