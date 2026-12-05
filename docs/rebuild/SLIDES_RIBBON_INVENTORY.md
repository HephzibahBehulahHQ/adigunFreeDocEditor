# Slides ribbon inventory

The complete placed inventory lives in `ui-rebuild/src/slides-ribbon-catalog.ts`. `SlidesRibbon.tsx` renders it with the shared `OfficeRibbon`; `SlidesRibbonConnected.tsx` connects the existing text, vector-shape and slideshow engines. Counts describe visibility, not functional completion.

| Tab | Groups | Top controls | Nested entries | Total entries |
| --- | ---: | ---: | ---: | ---: |
| Home | 7 | 48 | 103 | 151 |
| Insert | 10 | 23 | 44 | 67 |
| Design | 2 | 7 | 4 | 11 |
| Transitions | 2 | 8 | 0 | 8 |
| Animations | 2 | 5 | 0 | 5 |
| Slide Show | 2 | 4 | 0 | 4 |
| Review | 3 | 10 | 2 | 12 |
| View | 5 | 15 | 0 | 15 |
| Tools | 2 | 6 | 0 | 6 |
| Premium | 2 | 7 | 0 | 7 |
| Adigun AI | 2 | 5 | 0 | 5 |
| **Total: 11 tabs** | **39** | **138** | **153** | **291** |

Every entry has a stable, unique command ID. Split controls preserve one logical command placement while exposing a direct action and a separate options trigger. Font family, size and color inputs preserve their native editing behavior; the shared renderer retains companion palette menu entries. Checked formatting buttons expose `aria-pressed`.

## Reference coverage

The owner's Slides Home and Insert screenshots, `RIBBON_ACCEPTANCE.md` and `specifications/workspaces.txt` provide the authoritative mandatory control lists. The supplied detailed specification enumerates Design, Transitions, Animations and Slide Show. All source-defined layouts and five basic shapes are preserved. AI branding is Adigun AI.

Review, View, Tools and Premium submenu details were not exhaustively enumerated in the supplied Slides references. Their current extended inventories are candidates requiring comparison against the owner's matching Slides screenshots or authoritative version-specific reference. Additional nested options outside the explicitly enumerated source lists also require that comparison. These controls must not be presented as proven exact WPS parity.

## Functionality and remaining gaps

The connected subset uses actual selected-text marks, font family/size, text colors/highlighting, paragraph alignment, five vector-shape insertion commands, slide insertion/deletion and existing slideshow launch commands. Native saved projects and the declared editable PPTX subset remain the persistence contracts for those engines. Unsupported leaves remain visible and marked unavailable; a disabled item does not meet functional acceptance.

Layout variants, section operations, bullets/numbering, shape effects, pictures, arbitrary text boxes, media, charts, transitions, animations, presenter setup, advanced review/master views, add-in/macro engines and AI service commands remain incomplete unless separately implemented and verified. Named color palettes are inspectable inventory entries; their presence does not establish a working palette engine. No purchase, cloud or AI response is simulated as successful functionality.

## Verification

`slides-ribbon-catalog.test.ts` checks ordered tabs, unique IDs, counts, mandatory screenshot controls, shape choices and layout choices. `browser-slides-ribbon.mjs` inspects every rendered tab/group/control/menu entry and writes per-tab screenshots plus a report. `browser-slides.mjs` exercises the connected editing, history, file round trips and editable shape workflows. Browser execution, deployment and live verification are coordinated by the root agent; catalog tests and type checking alone do not prove delivery.
