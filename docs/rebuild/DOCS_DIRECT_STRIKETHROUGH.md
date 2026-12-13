# Docs Font: direct single Strikethrough

Pending runtime delivery. This profile connects the existing Font dialog's single Strikethrough checkbox to the same semantic strike mark used by the toolbar and editor Mod-Shift-S shortcut. It does not claim complete Font dialog support.

Selected text initializes to on, off or mixed based on every selected text run's actual mark. Mixed uses the native checkbox indeterminate state and aria-checked=mixed. A collapsed caret reflects stored/current marks but Apply still requires a nonempty editable text selection. An explicit false removes only the selected direct mark; other marks, attributes, paragraphs and retained original Word source remain intact. Family/style/size/color can be applied with it in one undo step. Unsupported changed fields, including Double strikethrough and underline controls, continue to block Apply.

Native HTML and rebuilt Word export/import preserve supported positive strike marks and direct-mark absence. OFF is absence of the mark, **not** an explicit negative Word run property: this profile does not add w:strike val=0 or promise preserved inherited Word-style strike overrides. Original source bytes remain available separately.

Acceptance commands (from ui-rebuild):

- node --experimental-strip-types --test tests/docs-font-settings.test.mjs tests/docs-font-style.test.mjs tests/docs-paragraph-settings.test.mjs tests/docs-engine.test.mjs
- VITE_PRODUCT_TRIALS=true npm run build
- DOCS_STRIKE_ACCOUNT_REQUIRED=1 node tests/browser-docs-font-strike.mjs
- python tests/validate-docs-font-strike.py (requires python-docx)
- DOCS_FONT_ACCOUNT_REQUIRED=1 node tests/browser-docs-font-settings.mjs

The new browser must prove real downloaded native and DOCX fresh-editor reopens, every selected run on/off, original Word bytes, mixed/on/off accessibility state, combined patch undo/redo, toolbar/keyboard consistency and empty/stale/read-only/guest-expiry/immediate-reauthentication guards. Its independent reader checks actual downloaded Word runs and exact native original-source bytes. No CI/package wiring is changed by this module branch; the serial integrator owns required-check wiring and live evidence.

Local validation (module runtime 11516f4, before integration): TypeScript and production-trials build passed; final Engine/Font/FontStyle/Paragraph group passed 190 tests (Font file: 11 tests). Mandatory account browser and independent Word/native reader passed. Plain strike-only runs do not synthesize textStyle. Read-only coverage sets editability false and clicks the held Apply button in the same JavaScript evaluation before React can dismiss the dialog, then checks unchanged model/undo/redo, eventual dismissal and a detached held click. After guest expiry and immediate synthetic fixture authentication, a fresh real Strike Apply and undo succeed.

Test-fixture corrections: retained failure logs showed unrelated HTML color/null attribute canonicalization; the combined-family fixture authors explicit canonical supported attrs while a separate plain paragraph stays unformatted. A deliberately authored inline line-height 1.25 lies outside the existing Word exporter profile and was corrected to an explicit empty optional line-height in the Word-supported fixture. A focused model test retains and verifies the export refusal for actual inline line-height; no exporter guard or runtime preservation was weakened. Native canonical HTML/JSON, every supported mark, original source bytes and undo/redo assertions remain exact. A read-only test initially expected a surviving disabled dialog; it now correctly requires the existing access-change dismissal and immediate-click guard.

Existing mandatory-account Font, Font Style and Paragraph browsers and their independent python-docx readers also passed against the same production build. They retain their legacy supported formatting, source/file and account assertions; the Font browser's unsupported-effect example now uses Double strikethrough because single Strikethrough is connected. No menu or runtime build configuration changed in this test follow-up.
