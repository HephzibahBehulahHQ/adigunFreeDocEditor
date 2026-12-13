# Explicit test fixture migration — b1258dd

This initial review commit adds only a Node-side synthetic fixture factory and its
three focused tests. No application default, shared browser server, built-entry
helper, backend fixture or privacy assertion is changed. The default factory returns
four Quick Start documents; optional generic presentation cases support grouping
coverage without personal filenames. Every call produces independent documents;
fixture identity prefixes can distinguish synthetic account data.

`workspaceSeedImports()` supplies the existing native import format for explicit
feature-test file input. It does not turn native JSON into an Office file or add
application test hooks. No fixture is installed automatically. No browser/build
checks have been run.

## Confirmed storage contract and current migration

Root owns the production empty default and owner encryption. The confirmed contract is
sessionStorage `adigun-private-guest-identity-v1` containing `{scope,key}` (each64lowerhex),
and AES-GCM ciphertext only at localStorage `adigun-private-workspace-v1:<scope>`.
The helper now uses the actual production vault codec, explicit per-window/page one-shot
initialization, and Node-only decrypted reads/polling. Real signed response fields
`storageScope`/`storageKey` are observed by the Node driver and never persisted as signed
keys. Seven focused helper tests pass; browser/DOM syntax checks pass. No build or browser
suite has run against the pending integrated privacy application.

Existing feature tests now explicitly seed before boot; old global storage selectors
use authenticated vault reads. Malformed native bookmark state is explicitly encrypted
as invalid input and its UI must remain EMPTY; no valid fallback fixtures are added.
Autosave's write/quota interception targets the new private namespace, and assertions
read actual decrypted data rather than looking for plaintext inside ciphertext.

Owner-boundary migration now covers all17existing browser register/sign-in cases.
A newly signed member must render an empty workspace before a normal native file import
creates member-owned data. The captured Guest source vault remains unchanged; held old
editor/action handles cannot mutate the new member workspace. Imported members start with
fresh editor/Undo instances. Guest trial deadline expiry itself retains its same-owner
readonly editor under the Studio gate; it does not destroy that editor. Actual owner change
destroys it. Signed-member expiry/recovery remains covered by root's independent privacy
browser rather than an automatic fixture initializer.

Seven focused fixture tests plus twelve model tests pass (19total). All browser test
syntax checks pass. No combined application build/browser/full-suite result is claimed.
Root's fresh-context and A/B privacy tests remain unseeded and untouched.

Required adapter behavior:

- Explicit per-test call with exact origin and explicit synthetic identity/documents.
- Write only the private namespace and session identity contract; never write/read the
  obsolete global files key as a fixture fallback.
- Use the actual production encryption/validation implementation from Node where it is
  a pure reusable module; do not duplicate or weaken cryptography.
- Prefer context initial storageState plus explicit guest session initialization, or a
  page-scoped one-shot initializer with an exact origin guard. Never re-seed on reload,
  logout, new tabs, malformed data or identity changes.
- JSDOM callers explicitly prepare their own window before evaluating the real built
  entry. builtEntryForDom() remains unseeded; nativeAccountServer remains transport-only
  and is owned by the backend agent.
- Privacy fresh contexts and corruption tests stay wholly unseeded. Test fixture imports
  never appear in application source, Vite entry or public assets.

## Selective adaptation order

1. Review the implemented exact-contract adapter and scoped read helpers with root.
2. Migrate the five DOM selector tests and existing explicitly prepopulated DOM tests;
   replace all direct global-key reads with the real scoped encrypted read helper.
   Keep workspace-account's initial empty/account state assertions unseeded.
3. Migrate feature browsers explicitly before their first navigation, seeding only the
   module(s) required. Rename old personal PDF selectors to the generic PDF Quick Start;
   remove assumptions of nine default files (four plus optional four presentations).
4. Update autosave's Storage.setItem instrumentation and quota injection to recognize
   exactly the current private scope. Read/decrypt via the actual storage implementation;
   do not count fixture setup writes as AutoSave writes.
5. Keep browser-docs-bookmarks' malformed-storage page empty; replace its old seeded
   fallback assertions with empty/no-restored-invalid-document assertions. Do not install
   fixtures on that page to rescue selectors.
6. Coordinate account tests with backend agent's distinct stable identities. Same-owner
   expiry/reauthentication preserves drafts; changing verified owner cannot reveal a
   prior guest/account workspace. Explicitly seed only feature-test contexts that need
   documents, including legacy route contexts where appropriate; never seed fresh
   privacy contexts or stale-session race probes.
7. Remove production filename-based E8 special handling under root ownership; feature
   tests requiring budget totals explicitly select E8. Replace model.test.ts's seedFiles
   coverage under root ownership with empty-default/privacy checks; fixture grouping is
   covered here instead.

Root retains main/model/privacy-test ownership; this branch will not edit those files.
No full build/browser run until a verification slot is granted. After migration, inventory
and CI command coverage must be regenerated against merged main rather than c382.

## Exact baseline inventory

These searches include partial Quick labels, not only full filenames. They are an
adaptation inventory, not permission to seed every matched test. Existing self-contained
import/blank-document tests should continue using their own fixtures.

### Seed-label selectors (78)

- `browser-codes.mjs`
- `browser-docs-bookmarks.mjs`
- `browser-docs-caption-settings.mjs`
- `browser-docs-font-settings.mjs`
- `browser-docs-footnote-settings.mjs`
- `browser-docs-fullscreen-menus.mjs`
- `browser-docs-fullscreen.mjs`
- `browser-docs-hierarchy.mjs`
- `browser-docs-interface-audit.mjs`
- `browser-docs-links.mjs`
- `browser-docs-page-color.mjs`
- `browser-docs-paragraph-settings.mjs`
- `browser-docs-pictures.mjs`
- `browser-docs-review-columns.mjs`
- `browser-docs-ribbon.mjs`
- `browser-docs-text-settings.mjs`
- `browser-docs-view.mjs`
- `browser-docs-visibility.mjs`
- `browser-drive-files.mjs`
- `browser-file-menu.mjs`
- `browser-interface-preferences.mjs`
- `browser-local-autosave.mjs`
- `browser-local-file-save.mjs`
- `browser-native-account-lifecycle.mjs`
- `browser-pdf-annotations.mjs`
- `browser-pdf-form-editing.mjs`
- `browser-pdf-hierarchy.mjs`
- `browser-pdf-history.mjs`
- `browser-pdf-interface.mjs`
- `browser-pdf-note-move.mjs`
- `browser-pdf-notes.mjs`
- `browser-pdf-ribbon.mjs`
- `browser-pdf-squiggly.mjs`
- `browser-pdf-text-markup.mjs`
- `browser-pdf-text-selection.mjs`
- `browser-pdf.mjs`
- `browser-ribbon-layout.mjs`
- `browser-settings-account-access.mjs`
- `browser-sheets-alignment-settings.mjs`
- `browser-sheets-borders.mjs`
- `browser-sheets-clear.mjs`
- `browser-sheets-context.mjs`
- `browser-sheets-duplicates-format.mjs`
- `browser-sheets-fill-format.mjs`
- `browser-sheets-format.mjs`
- `browser-sheets-galleries.mjs`
- `browser-sheets-hierarchy.mjs`
- `browser-sheets-insert-rows.mjs`
- `browser-sheets-more-hierarchy.mjs`
- `browser-sheets-native-clipboard.mjs`
- `browser-sheets-number-settings.mjs`
- `browser-sheets-paste-values.mjs`
- `browser-sheets-ribbon.mjs`
- `browser-sheets-sort-format.mjs`
- `browser-sheets-ui-audit.mjs`
- `browser-sheets.mjs`
- `browser-slides-arrange.mjs`
- `browser-slides-clipboard.mjs`
- `browser-slides-design.mjs`
- `browser-slides-font-apply.mjs`
- `browser-slides-gradient.mjs`
- `browser-slides-interface-audit.mjs`
- `browser-slides-layouts.mjs`
- `browser-slides-page-setup.mjs`
- `browser-slides-paragraph-apply.mjs`
- `browser-slides-ribbon.mjs`
- `browser-slides-shape-style.mjs`
- `browser-slides-show-setup.mjs`
- `browser-slides-text-settings.mjs`
- `browser-slides-vertical-align.mjs`
- `browser-slides-visibility.mjs`
- `browser-slides.mjs`
- `browser-xlsx-inert-protection.mjs`
- `workspace-close.test.mjs`
- `workspace-csv.test.mjs`
- `workspace-layout.test.mjs`
- `workspace-sheet-history.test.mjs`
- `workspace.test.mjs`

### Direct legacy storage access (57)

- `browser-docs-bookmarks.mjs`
- `browser-docs-pictures.mjs`
- `browser-file-menu.mjs`
- `browser-interface-preferences.mjs`
- `browser-local-autosave.mjs`
- `browser-pdf-form-editing.mjs`
- `browser-pdf-hierarchy.mjs`
- `browser-pdf-history.mjs`
- `browser-pdf-interface.mjs`
- `browser-pdf-note-move.mjs`
- `browser-pdf-notes.mjs`
- `browser-pdf-oval.mjs`
- `browser-pdf-ribbon.mjs`
- `browser-pdf-text-selection.mjs`
- `browser-pdf.mjs`
- `browser-sheets-alignment-settings.mjs`
- `browser-sheets-borders.mjs`
- `browser-sheets-clear.mjs`
- `browser-sheets-duplicates-format.mjs`
- `browser-sheets-fill-format.mjs`
- `browser-sheets-format-settings.mjs`
- `browser-sheets-format.mjs`
- `browser-sheets-insert-rows.mjs`
- `browser-sheets-native-clipboard.mjs`
- `browser-sheets-number-settings.mjs`
- `browser-sheets-paste-values.mjs`
- `browser-sheets-sort-format.mjs`
- `browser-sheets-typed-if.mjs`
- `browser-slides-arrange.mjs`
- `browser-slides-clean-canvas.mjs`
- `browser-slides-clipboard.mjs`
- `browser-slides-design.mjs`
- `browser-slides-gradient.mjs`
- `browser-slides-layouts.mjs`
- `browser-slides-page-setup.mjs`
- `browser-slides-safe-overflow.mjs`
- `browser-slides-shape-style.mjs`
- `browser-slides-show-setup.mjs`
- `browser-slides-text-settings.mjs`
- `browser-slides-visibility.mjs`
- `browser-slides.mjs`
- `browser-xlsx-inert-protection.mjs`
- `workspace-autosum.test.mjs`
- `workspace-close.test.mjs`
- `workspace-csv.test.mjs`
- `workspace-layout.test.mjs`
- `workspace-markdown.test.mjs`
- `workspace-ranges.test.mjs`
- `workspace-sheet-clipboard.test.mjs`
- `workspace-sheet-duplicates.test.mjs`
- `workspace-sheet-fill.test.mjs`
- `workspace-sheet-filter.test.mjs`
- `workspace-sheet-find.test.mjs`
- `workspace-sheet-history.test.mjs`
- `workspace-sheet-sort.test.mjs`
- `workspace-sheet-view.test.mjs`
- `workspace.test.mjs`

### DOM built-entry consumers (19)

- `workspace-account.test.mjs`
- `workspace-autosum.test.mjs`
- `workspace-close.test.mjs`
- `workspace-compare.test.mjs`
- `workspace-csv.test.mjs`
- `workspace-layout.test.mjs`
- `workspace-markdown.test.mjs`
- `workspace-metadata.test.mjs`
- `workspace-ranges.test.mjs`
- `workspace-sheet-clipboard.test.mjs`
- `workspace-sheet-duplicates.test.mjs`
- `workspace-sheet-fill.test.mjs`
- `workspace-sheet-filter.test.mjs`
- `workspace-sheet-find.test.mjs`
- `workspace-sheet-history.test.mjs`
- `workspace-sheet-sort.test.mjs`
- `workspace-sheet-view.test.mjs`
- `workspace-tools.test.mjs`
- `workspace.test.mjs`
