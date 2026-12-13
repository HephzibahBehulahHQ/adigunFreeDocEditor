# Docs Paragraph: left indentation in centimetres

Pending integration and runtime delivery. Connect only the Paragraph dialog's Left field; Right, special/first-line/hanging indent and Before/After line-unit fields remain outside this profile. Existing point-based Before/After control remains available separately.

The supported Left range is 0–12.7 cm (0–480 CSS pixels). Explicit edits round to the nearest Word twip (1/1440 inch); 1.25 cm becomes 709 twips and the pixel model stores 709/15. Existing source indentation remains untouched unless edited. Mixed selections show an empty Mixed field; unsupported ancestor selections show an unavailable hint rather than inventing an effective list indentation. A no-op preserves content, undo and redo; combined alignment/line/left changes use the existing atomic guarded Paragraph Apply transaction.

Ordinary paragraphs, headings and paragraphs in table cells use the existing native and Word indentation paths. Lists, blockquotes and unknown containers reject an indent patch before any part of a combined change is dispatched. Their existing alignment/line-only behavior is unchanged. Word list indentation is deliberately excluded because existing export adds a list offset and import discards list positions; blockquotes have no faithful existing Word block writer. No right-indent or general CSS-length import compatibility claim is added.

The native parser preserves fractional pixel margins instead of truncating them to integers. Native HTML includes an exact numeric data-docs-indent marker because Chromium rounds CSS margin serialization to about six significant digits. The marker is accepted only if finite, within 0–480 and its detached-element canonical CSS serialization exactly matches the visible margin; stale or malformed markers fall back to the CSS value. Word import emits the same marker alongside its existing non-list left margin so exact integer Word twips are retained before HTML serialization. No writer or shared schema changes are required. The existing original Word source bytes and account/selection/revision/read-only/modal guards remain in place.

Acceptance commands from ui-rebuild:

- node --experimental-strip-types --test tests/docs-engine.test.mjs tests/docs-paragraph-settings.test.mjs tests/docs-font-settings.test.mjs tests/docs-font-style.test.mjs
- VITE_PRODUCT_TRIALS=true npm run build
- DOCS_INDENT_ACCOUNT_REQUIRED=1 node tests/browser-docs-left-indent.mjs
- python tests/validate-docs-left-indent.py (requires python-docx)

The independently authored fixture starts ordinary and table paragraphs at 567 twips. Actual native/Word downloads and fresh editor reopens must preserve edited 709-twip indents, original bytes, marks and unselected paragraphs. Tests also cover mixed/current values, explicit zero, maximum and invalid values, list/blockquote atomic refusal, combined undo/redo, genuine no-op/Redo, stale revisions, immediate read-only held Apply clicks, guest expiry and immediate reauthentication. The serial integrator owns package/workflow wiring and live evidence; this module does not publish.

First actual-browser attempts retained the exact assertions and exposed two real precision boundaries: native CSS serialization and Word importer HTML serialization (47.266666666666666 became 47.2667). Separate Docs-owned fixes preserve the original numeric value at each boundary; the tests do not round expected native or Word-reopened model values. Upper-range 6236-twip values are also tested through actual native and Word downloads/fresh reopens.

Local module acceptance passed at runtime 64a2dff: 197 combined Docs Engine/Paragraph/Font/FontStyle unit tests, TypeScript/production-trials build, mandatory Left account browser and independent python-docx/native/source reader. The final browser also covers actual mixed ordinary/list and ordinary/blockquote selections: combined Left+alignment Apply refuses with unchanged content/undo/redo; a new alignment-only draft genuinely applies and undoes. Paragraph, Font, Font Style and direct Strike account browser regressions and all four independent readers passed against the same production build. No build/package/workflow/shared main changes are included; required new browser/reader wiring and final live verification remain with the serial integrator.

Runtime changes are limited to DocsTextSettings.tsx, docs-paragraph-settings.ts, docs-engine.ts and the separately approved docs-docx-import.ts precision marker. The independent input fixture can be regenerated with tests/fixtures/make-independent-left-indent.py; it is authored using python-docx, not the application exporter. Generated downloads/reports and dependencies are not committed.
