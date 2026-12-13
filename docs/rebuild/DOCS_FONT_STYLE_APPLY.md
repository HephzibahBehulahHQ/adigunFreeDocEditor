# Docs four-style typography increment

This is a separate, pending extension of the already delivered Font family/size/color profile. It adds four supported Font style choices: Regular, Bold, Italic and Bold Italic. It is not the complete platform/font-provided style catalogue, script-specific typography or full WPS parity.

## Behavior and boundaries

Home → Font settings seeds the actual selected text's effective style, including inherited heading typography. Exact 400/normal, 700/normal, 400/italic and 700/italic values map to the four choices. Mixed selections remain explicit. A computed custom weight such as Heading 2's 650 says Current rather than pretending to be exact 700. Returning the draft to its current/mixed value discards that change. Other changed unsupported fields still block Apply.

An explicit choice writes direct 400/700 and normal/italic overrides while normalizing positive semantic Bold/Italic marks. Regular and Italic therefore suppress inherited heading bold; Regular and Bold explicitly suppress italic. Positive semantic Bold renders at 700 rather than relative bolder inside a 650 heading. Font style can be combined atomically with the existing family, half-point size and color patch. Other selected-run attributes/marks and untouched text/paragraph structure remain intact.

Bold/Italic toolbar state now reads effective selected typography, with mixed state retained in the format reader. Toolbar commands and Docs-local Ctrl+B/Ctrl+I use the same channel transitions, including caret stored marks and subsequent typing. Changing one channel preserves the other and unrelated formatting. Existing named style/heading metadata is not rewritten. Native HTML retains direct overrides. DOCX writes positive and negative `w:b`/`w:i` run properties, so a Regular run remains regular inside a bold Heading 2 or table header after export/import. Contradictory positive semantic and negative direct overrides reject DOCX export instead of silently claiming a valid result.

Arbitrary direct numeric-weight import remains outside this increment. Existing parser behavior is unchanged; the custom-weight seed guarantee applies to actual retained/computed typography, including the existing CSS heading weight 650. No arbitrary-weight schema, font installation, variable-font catalogue or complex-script style engine was added.

Font Apply retains its nonempty text-selection snapshot and latest root account/access getter. Collapsed/read-only/destroyed/foreign/revised selections refuse; unsupported/code selections and invalid combined patches refuse atomically. A plugin-refused transaction produces an explicit error. Exact repeated direct styles and equivalent existing family/size/color patches do not dispatch or consume redo. A genuine Apply is one isolated undo entry. Cancel and expired drafts do not change content; reauthentication cannot revive a pre-expiry draft. Original DOCX source bytes remain attached to the native project and downloadable unchanged.

## Acceptance evidence and release gates

Runtime candidate: `cdc6f5cb69404646de694e6d985d86a536d42b8a` (later test/docs-only commits do not change its runtime).

- Nine `tests/docs-font-style.test.mjs` cases cover all four choices in ordinary paragraphs and partial heading runs; other marks/attrs; actual/custom/mixed reading; toolbar and Ctrl+B/I transitions; caret typing; atomic combination and no-op redo; invalid/code/refused/stale cases; native/DOCX positive+negative run properties; contradictory-override refusal; and Regular inside a bold table header.
- `tests/browser-docs-font-style.mjs` uses the compiled production-trial build and native account Worker fixture. It opens a genuine independent DOCX, checks computed 400/700 and normal/italic values plus toolbar states for all four choices, undo/redo, keyboard/toolbar transitions, unsupported/no-op/stale drafts, actual native/DOCX downloads and fresh-editor reopens, original-source byte equality, and guest expiry → password/OTP reauthentication → a new authorized draft.
- `tests/docs-font-style-independent.py` uses python-docx to independently inspect model and actual browser DOCX outputs, including explicit false Bold/Italic values inside the retained bold Heading 2 style and retained family/size/color.
- Existing Docs engine, Font and Paragraph model checks retain their substantive semantic assertions. The toolbar test now also requires the intended direct 700/italic textStyle attributes. Existing Font/Paragraph account browsers and independent readers, multiwidth draft inspection, full Docs ribbon inventory/formatting smoke and shared modal native-key isolation remain regression gates.

Run from any working directory using source-relative paths as appropriate:

```
node --experimental-strip-types --test ui-rebuild/tests/docs-font-style.test.mjs
VITE_PRODUCT_TRIALS=true npm run build --prefix ui-rebuild
DOCS_STYLE_ACCOUNT_REQUIRED=1 node --experimental-strip-types ui-rebuild/tests/browser-docs-font-style.mjs
python3 ui-rebuild/tests/docs-font-style-independent.py
```

The browser supports `DOCS_STYLE_URL` for a separate actual-origin delivery test, without the local account/OTP fixture. It rejects combining that external URL with the required-account fixture flag. Model/browser artifacts live in ignored `ui-rebuild/work/docs-font-style/`. Root must add the new unit/browser/independent-reader commands to package/workflows; no shared main, account, OfficeRibbon, package or workflow files were modified by this module.

No publication was performed by the module agent. Normal current-head checks, final integrated production validation, exact live source/assets and actual-origin behavior verification remain release gates. The earlier delivered Font profile and broader incomplete editor goal remain separate.

Local delivery evidence before root integration: production-trials build passed for the exact runtime above; the new required-account browser and both independent style DOCX artifacts passed. Existing required-account Font and Paragraph browsers plus their independent readers passed. The historical Font/Paragraph inspection passed at 2027/1440/1024 with unchanged document/history and no browser errors; the full 276-placement Docs ribbon inventory and actual Arial/24pt/Bold smoke passed; shared feature-dialog native undo/redo/cut/paste isolation passed. The combined existing Docs engine/Font/Paragraph plus eight initial style cases passed all 181 tests; the final nine style cases, including the additional table-header roundtrip, passed separately. Typecheck passed. These are local checks, not a production-delivery claim. No legacy assertions were removed: the original semantic-mark list now additionally requires the intended direct textStyle attributes.
