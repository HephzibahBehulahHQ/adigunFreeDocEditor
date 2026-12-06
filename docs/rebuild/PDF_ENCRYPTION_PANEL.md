# PDF Protect / Encryption settings — source audit and bounded visibility batch

This batch supplies inspectable local settings, not encryption. It leaves source/history engines, main, shared rendering, Notes/markup/AI and all frozen earlier commits unchanged. The primary agent owns publishing.

## Evidence reviewed before implementation

- [Official Academy business-PDF guide](https://www.wps.com/academy/how-to-password-protect-a-pdf-for-business-quick-tutorials-1881491/) displays September 14, 2026, but its embedded screenshot asset paths date to 2024. The article's actual English screenshots were inspected, rather than relying on search-result snippets.
- [Protect → Encrypt screenshot](https://res-academy.cache.wpscdn.com/images/seo_posts/20240617/2716c17a9fe35f0c97a9626c540a5355.png) establishes the native entry route. Its permanent tab order differs from the owner's chosen application order; that order is not changed here.
- [Encryption dialog screenshot](https://res-academy.cache.wpscdn.com/images/seo_posts/20240617/d0a0d309b05a549a700a403759dd9845.png) establishes the precise two groups, input labels, permission categories and ordering implemented below.
- [Official 2023 PDF blog](https://pdf.wps.com/blog/how-to-protect-unprotect-pdf-post1872641/) and its [actual dialog screenshot](https://res-academy.cache.wpscdn.com/images/seo_posts/20230213/f39187488252879a5bb3243b5046612b.png) corroborate that profile. The older Academy encryption page is actually dated October 25, 2021 despite newer search metadata. Do not call these images proof of every current platform/version.

External images are research references only; no proprietary screenshot or graphic is packaged. Inspected local files are `/tmp/wps-pdf-encrypt-{2023,open,edit}.png`; the `open` local file shows the entry ribbon and `edit` shows the dialog.

### Confirmed visible order

1. Set the open password checkbox; Password; Confirm Password.
2. Set password of editing and extracting checkbox; Password; Confirm Password.
3. Encrypt the following functions; Select All; Print; Copy; Notes; Insert and delete pages; Fill out forms and comments.
4. Native dialog action labels Confirm and Cancel, and title Encryption.

Only those permission categories are supplied. No invented algorithms, AES versions, security-method menus, certificate selectors, restrictions, cloud settings or password validity claims are added. The native screenshot's strength bars and General/Weak examples are not reproduced as simulated ratings: its assessment algorithm is unknown. Its ambiguous 6–128 bit placeholder is not converted into an invented character-count security rule.

## Runtime boundary and draft lifetime

`PdfEncryptionOptions` supplies only the body for the existing `pdf-encrypt` inspection panel. The existing owner-catalog title **Encrypt with Password** and shared disabled **Apply / Close** footer are preserved; they differ from the native **Encryption / Confirm / Cancel** wording. This limited batch is not an exact-dialog parity claim. `PdfRibbon` changes only the body renderer/import. Actual binary edits, busy guards, view logic, operation error messages and every existing command remain unchanged.

Password values use uncontrolled masked DOM inputs. They are never put into React/application state, props, a source/history object, browser storage, logs, downloads or network calls. There is no submit form or mutation callback. Autocomplete is disabled. Local booleans and permission checkboxes describe drafts only and do not enforce permissions. Apply remains disabled regardless of values.

Unchecking a password group immediately blanks its two DOM inputs; disabling the editing group also clears its local restriction selections. Unmount cleanup captures the actual field subtree and blanks every password input. Shared Close, Escape, backdrop closure, tab/document unmount and reopening therefore discard these drafts. Browser extensions/password managers and physical memory zeroization are outside an application DOM-cleanup guarantee; no claim of cryptographic erasure is made.

No existing file is marked protected or unprotected, no status is faked, no encryption password is retained, and no processing/success message is emitted. Any later genuine encryption engine must have its own authorized security/profile and independent-reader/history acceptance; it is outside this batch.

## Verification

`node tests/browser-pdf-encryption-panel.mjs` self-starts a separate Vite development fixture on port 4182 and cleans up its own server. `PDF_ENCRYPTION_PANEL_URL` optionally supplies the full fixture URL. It mounts the actual PdfRibbon Protect tab with genuine sample PDF source bytes and a real bounded PdfHistory containing a redo snapshot, without modifying production main.

At 2027, 1440 and 1024 pixels, browser verification covers source order, four masked inputs, checkbox prerequisites, local Select All/mixed state, genuine typing, disabled Apply, Tab/Shift+Tab trapping, Escape/Close focus restoration, uncheck clearing, detached-node clearing on unmount and blank/unchecked reopening. Saved source, binary/history/page/view/dirty snapshot and application callback count remain unchanged. Browser local/session storage must be identical and no network request may occur while drafts are entered/closed. Screenshots contain masked inputs; no draft values are written into DOM attributes or report artifacts.

Local reports/screenshots are in `ui-rebuild/work/browser/pdf-encryption-panel/`. This is component/hierarchy evidence, not production-live or functioning-encryption evidence. Recheck the integrated site before publishing or claiming its runtime behavior.

## Current Notes / Form / Stamp release port

This final local candidate is based on `b3a9655c4ab7f0b71002ac6f84ef57c711d1e26a`, itself based on merged Notes `403e137f30cbbe7e33165486756d8fb4f55d7425`. It preserves the exact current `inspectUnavailable={!busy&&!blocked}` gate, native Form entry renderer, Stamp source scope and existing Notes/source/page/task guards. Encryption settings now also take the exact current source identity; source replacement clears all masked DOM values and resets local checkboxes before paint. This is draft cleanup only, never encryption or permission enforcement. The parent supplies the queued Circle shared-gallery dependency; the local temporary Circle-only test patch is excluded from this commit. No shared renderer rewind is included.

The encryption browser fixture additionally replaces the source identity while drafts exist, verifies clearing, and checks busy inspection is disabled. Neither fixture action changes its genuine binary-history snapshot. Permanent inventory remains 124 placements with 31 separate Form Editing contextual placements. No new commands, processing engines, provider/service connections, AI or standalone Tools are introduced.

Current combined verification passed: production build; 34 PDF unit checks and 8 lifecycle checks; all three widths for encryption, isolated Form context, actual app Form Editing and Stamp hierarchy; genuine Notes creation/edit/removal/save/reopen/draft/no-op regression; full binary-history regression. Independent pypdf readers passed Notes and history exports. These tests establish draft inspection invariants and preserved existing behavior, not encryption functionality.
