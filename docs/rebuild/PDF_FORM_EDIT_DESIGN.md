# PDF contextual Form Editing ribbon — source audit and integration design

Historical source audit, prepared before runtime integration. The current isolated integration is documented in PDF_FORM_CONTEXT_COMPONENT.md; its existing frozen predecessors remain unchanged. This audit grants no additional processing scope. Form processing, selected-text markup and AI remain outside this visibility batch.

## Authority and observed reference differences

Owner requirements remain `specifications/workspaces.txt`, Module 4, plus the later direction to expose menus/settings first, preserve genuine commands, keep unavailable processing disabled, and avoid public implementation-status labels. Product branding remains AdigunFreeDocEditor / Adigun AI.

The [official WPS Edit Form guide](https://help.wps.com/c/wps-pdf-annotation-protection/2080534330899451905-guide-to-using-edit-form-feature-in-wps-pdf?entry=category) was reviewed together with six linked English screenshots. The article calls the contextual tab **Form Edit**, but the screenshots actually label it **Form Editing**. Prefer the visible screenshot label for this reference profile; record the article alias rather than rendering duplicate tabs.

| Evidence | Actual image reviewed | What it establishes |
| --- | --- | --- |
| Entry and field menu | [fields](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/fb7ff5936547404c8ca971a50e9ab8c9.png) | Fill & Sign → Edit Form; contextual Form Editing; field menu; Pan, Select and Exit |
| Font | [font menu](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/accb7b4e204940b68782ef85da965f2a.png) | Scrolling installed-font list, not a fully enumerated fixed menu |
| Font Size | [size menu](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/0671430c3c1a40b6ada807ad86dcbe82.png) | Editable-looking value and scrolling size menu; screenshot does not establish its complete range |
| Font Color | [color menu](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/7a34c960021e410087563d48606037c7.png) | Automatic; Theme Colors; Standard Colors; Other Colors(M)...; Eyedropper |
| Style | [style menu](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/16ec4900a2754006a8c75fdf5e90372b.png) | Displayed label **Style**, choices **Solid line**, **Dashed line**; article uses Line Style |
| Line Width | [width menu](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/cdedb1c4fe8543998ebc49b2c6273124.png) | Visible menu lists 1pt through 12pt in single-point steps |

Images are external research references only; do not copy proprietary artwork or package these screenshots as application assets. Reference copies inspected locally were `/tmp/wps-pdf-form-edit-{fields,font,fontsize,fontcolor,style,width}.png`.

Native screenshots use a different permanent tab order and singular Tool. They do not authorize replacing the owner's existing permanent order. Current source profiles also differ in Form Edit/Form Editing and Dropdown/Drop-down Menu naming. Do not silently conflate those profiles or claim exact parity.

## Activation and dismissal

Confirmed native route: **Fill & Sign → Edit Form → Form Editing**. Edit Form is an entry button, not an ordinary nested menu. The contextual ribbon includes **Exit**. A field selection exposes its appearance controls. The guide documents Delete for a selected form field, and disallows font/font-size changes for checkbox and radio fields. There is no available runtime form engine yet.

Proposed integration policy, explicitly an application decision where reference behavior is not established:

1. Add the source-confirmed Edit Form entry to Fill & Sign without removing any owner-required direct fill/sign controls.
2. Opening Edit Form activates a document-scoped contextual ribbon. Preserve the existing ten permanent tabs in exactly their order; insert Form Editing immediately before Adigun AI while the context is active. This follows the screenshot's before-AI relationship without deleting/reordering the owner's Tools or Premium additions.
3. Exit removes that context and returns to Fill & Sign. This return target is a proposed deterministic policy; the supplied screenshots do not prove the native return target.
4. A permanent-tab click may change the visible ribbon without deleting the context; explicitly Exit ends it. Native context-retention behavior on tab changes remains unverified. Confirm that behavior before claiming exact native interaction parity.
5. Keep context isolated by document ID and source identity. Switching to another document must not leak contextual controls or settings. Replacing/closing a PDF discards its form context. Reopening an unrelated source starts outside that context. Settings inspection must not mark the file dirty.
6. Existing PDF busy and pointer-ownership guards remain authoritative. Do not activate/deactivate an editing mode or mutate a source during a pending binary edit. Opening inspectable settings must not route a pointer gesture into the area-annotation engine.
7. Until a genuine persistent form engine exists, expose the source-backed choices/settings but disable insertion, property application and deletion. No invisible field creation, pretend save, fake signature or successful-processing message. Keep implementation tags in repository documentation only.

## Ordered controls and known options

These are the visible screenshot labels from left to right. The reference does **not** show named group captions. The clusters below are descriptive audit partitions, not invented native group names, and must not become public captions without further evidence.

| Audit partition (not a native caption) | Controls in screenshot order | Source-confirmed options / restriction |
| --- | --- | --- |
| Navigation | Pan; Select | Selection state is visible. Preserve actual existing PDF hand/pan behavior if reused; form-field selection is a separate unavailable capability. |
| Field insertion | Add Form Field dropdown | Text Field; Checkbox; Radio Button; Drop-down Menu; List Box; Button. The guide's shorter alias is Dropdown. |
| Typography | Font; Font Size; Font Color dropdown | Font/size menus scroll. Do not label the partially visible list exhaustive or claim installed Windows fonts are available in a browser. Font and size cannot apply to checkbox/radio fields. Color menu categories are documented above. |
| Appearance | Fill dropdown; Border Color dropdown | Exact palette values and every nested option still require direct matching screenshot inspection. Do not assume they equal the Font Color menu. |
| Stroke | Style dropdown; Line Width dropdown | Solid line / Dashed line; 1pt–12pt visible in the width screenshot. These are form-field border settings, not PDF page-line edits. |
| Exit | Exit | Visible native control. Use an actual close-context action, not document deletion or tab closure. |

Known baseline: **11 contextual root controls**. Add Form Field has six verified children; Style has two; Line Width has twelve. That establishes **31 placements before counting incomplete font, size or palette menus**. It is not a full native inventory count. Do not add these numbers to the permanent-tab catalog until a distinct contextual catalog is integrated and measured.

The Font Color menu has swatch grids and five named sections/actions; exact swatch color values are not identified by the article text. Do not invent hexadecimal values by treating a screenshot as an authoritative theme definition. Fonts and sizes may vary by platform/document. The screenshots do not establish gallery persistence, right-click form properties, keyboard shortcuts beyond Delete, field validation/calculation dialogs, or imported form-data format support.

## Suggested integration boundary

Keep the permanent `pdfRibbonTabs` catalog unchanged in meaning. Add a separate source-backed contextual catalog and a typed context state such as `null | { kind: 'form-editing'; documentId: string; sourceIdentity: object }`. Root owns title/menu tab insertion and activation. PdfRibbon owns contextual group rendering/settings inspection. Shared OfficeRibbon remains owned by the Docs agent.

Use a dedicated `onEnterFormEditing` / `onExitFormEditing` contract rather than inventing a permanent eleventh PDF tab or passing Form Editing through a general binary-edit command. The source identity should be a transient runtime identity, not persisted in native file data. Do not create PDF form metadata until actual form operations are implemented. Parent source/history remains the sole binary commit path for any later engine.

Public labels are feature names and legitimate settings/errors only. Disabled processing is not a functional-engine claim. Current renderer clean settings panels can support inspection, but the contextual activation route itself must be implemented in the shared top strip; replacing it with a modal called Form Editing would not match this reference.

## Acceptance before integration or parity claims

- Browser activation from Fill & Sign shows one contextual tab; all ten permanent tab IDs, order, open-document tabs and state remain intact. Exit dismisses only the context.
- At 2027, 1440 and 1024 pixels, inspect every known dropdown, scrollable menu and settings panel. Capture both the entry ribbon and contextual ribbon. Check separator alignment, field labels, icons, popup bounds, keyboard access and no overlap/clipping.
- Test all six field choices, both Style choices and the twelve evidenced width entries. Record unverified font/size/palette choices separately rather than hiding or fabricating them.
- Tab switching, PDF replacement/closure and document switching do not leak contextual state. Source replacement and pending-edit transitions honor existing alive/source and busy guards.
- UI-only activation, dismissal and settings changes preserve PDF bytes, selected page, view rotation/zoom, dirty baseline and undo/redo stacks. Save/download remains byte-identical.
- Unsupported processing remains disabled, with no fake success. Real form insertion/property mutation/deletion, when later authorized, requires standard AcroForm/widget structures, appearances, independent reader tests and actual binary history round trips. Those engines are outside this documentation batch.
- AI, Notes and selected-text markup integration remain paused. No pricing, paid service or native WPS membership requirements are imported into AdigunFreeDocEditor.
