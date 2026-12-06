# Slides interface audit — UI-only leaf on main

This change is based on `7319aacb930cabc75a34fdda18b738a7004341e0`. It does not import the separately prepared Design, gradient, shape-style or layout engines. Existing editing, history, file workflows, account protocols and all catalog command IDs/labels/options are preserved. AI processing and paid/service changes remain paused.

## Reference and scope

The owner's embedded WPS Presentation Home and Insert screenshots are the appearance references, alongside `RIBBON_ACCEPTANCE.md` and the detailed workspace specification. Product marks remain AdigunFreeDocEditor and Adigun AI. Review/View/Tools/Premium/AI submenu completeness and additional version-specific icon details cannot be established from those two screenshots; the catalog's documented reference gaps remain open. No exact pixel or complete WPS functional parity is claimed.

The audit inspects all 11 tabs, 39 catalog groups, 138 top controls and 153 submenu entries at 2027, 1440 and 1024 px. It checks group/control overlap, visible label clipping, popup bounds, complete known-option rendering and Escape focus restoration. Each tab/width gets a browser capture. Native color inputs retain their real accessible names, keyboard focus rings and existing formatting transactions. No AI command leaf or processing service is invoked by the audit.

## Confirmed presentation corrections

- Match the reference's 46 px menu row and 16 px tab type; the ribbon starts at y86 and remains 98 px high. Narrower tab strips retain visible scrolling rather than overlapping account/file controls.
- Move Bold and the other font style controls below family/size, widen the family picker to fit long font names and leave unselected text fields blank. Active/mixed selections continue to reflect the actual editor state.
- Restore semantic Paintbrush, File Plus, boxed Play, Folder, Trash and Radical icons instead of palette/plain-plus/generic fallbacks. Font-color and highlight controls use their expected letter/highlighter glyphs with actual color underlines. WordArt uses a decorative outlined A; its command support is unchanged.
- Place Reset/Section compactly and retain Delete Slide as an accessible compact icon. Expand the font/paragraph spacing and compact the drawing style controls, retaining actual native inputs when present and baseline catalog-only buttons otherwise.
- Stack Insert Art/Smart Graphics, Action Settings/Link and Object/Attachments as in the supplied reference. Resources has a visible divider; catalog grouping metadata remains unchanged. Group identities remain accessible while generic visible group captions absent from the reference are hidden.
- Give the existing Upgrade control the reference's rectangular proportions without adding any purchase or billing behavior. The existing Adigun AI tab has a decorative Adigun mark only; no AI behavior was added.

Measured 2027 px Home group starts after correction: Clipboard x9, Slide Show x185, Slides x359, Font x737.7, Paragraph x1145.7, Drawing x1521.7, Editing x1807.7. The earlier capture placed Font at x660.5, Paragraph x962.5 and Drawing x1188.5. Approximate external-reference anchors are asserted with a 20 px tolerance for platform font metrics; that tolerance is not a pixel-perfect comparison.

## Verification and remaining acceptance gaps

Production build passed. All 250 source tests, the compiled shared-workspace regression, existing full Slides browser workflow, held-frame clipboard regression and independent PPTX readers passed. The UI audit completed all 33 tab/width cases with zero overlap/clipped-label/popup-bound findings and zero runtime errors; all known menus restored focus after Escape. It additionally checks the reference header metrics, approximate Home anchors, font row placement, canonical icons, Insert stacks and visible keyboard focus on both native text-color controls.

Run `node --experimental-strip-types tests/browser-slides-interface-audit.mjs` from `ui-rebuild/` after a coordinated build. It starts only a local4176 preview unless `SLIDES_URL` is supplied, records completion/failure in `work/browser/slides-interface/report.json` and always cleans up its own browser/preview. The existing `test:browser` script includes it, with geometry enforcement enabled by default. A missing browser or failed launch is an error, not a bypass.

Raw same-platform reference bitmaps and exhaustive other-tab/dropdown screenshots are still needed for a true pixel comparison. The reference's additional header search/preview affordances are not silently fabricated as working commands. Unsupported processing, theme/layout/template fidelity and other catalog gaps remain tracked separately; this UI change does not convert unavailable buttons into working features. Root alone coordinates integration, deployment and live verification. These local checks are not a live-delivery claim.
