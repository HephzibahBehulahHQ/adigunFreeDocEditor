# PDF contextual Drawing Tools — source audit

Documentation only. Frozen visibility, Stamp, Form Editing, Notes and markup commits are unchanged. No main, shared renderer, PDF engine, build or deployment changes. AI processing stays paused.

## Reference profile and screenshots

The [official shape-annotation guide](https://help.wps.com/c/wps-pdf-annotation-protection/2080534320661155842-guide-to-using-shape-annotation-feature-in-wps-pdf?entry=category) was reviewed with all four linked contextual-ribbon screenshots below. Source text and visible English labels differ; the screenshot profile must not be silently replaced by the article's generalized terminology.

| Actual screenshot reviewed | Confirmed details |
| --- | --- |
| [Fill](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/a195098fdb154d29b87d51b9245b0768.png) | Drawing Tools tab; a rectangle with selection handles; Pan, Select, Fill Color, Border Color, Dash Type, Width, Begin Arrow Type, End Arrow Type, Exit; Fill Color palette categories |
| [Outline](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/00280e21e308479e97eb14421a8a36ad.png) | Actual displayed label **Border Color**, not article alias Outline Color; palette has Automatic |
| [Stroke styles](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/7bbcc2f241f449ddbfd6f68b2543a536.png) | Actual label **Dash Type**; nine visible graphical stroke rows, including two scalloped/cloud-like previews; no textual names or PDF dash arrays shown |
| [Stroke width](https://wps-kf-static.wpscdn.com/knowledge/md-images/2026/09/23/aa11387a89f747b18fee0e2e628e8c58.png) | Actual label **Width**, numeric spinner with **pt** unit and displayed value 1; not a screenshot of a preset width dropdown |

Images are external research references, not application assets. Local inspected copies are `/tmp/wps-pdf-drawing-{fill,outline,style,width}.png`. Do not copy proprietary artwork. Native screenshots use a different permanent tab order/singular Tool; this is not authority to replace the owner's existing ten permanent PDF tabs or Adigun branding.

## Selection versus creation mode — what is actually verified

**Confirmed:** the guide's property-editing routes explicitly begin by selecting a shape annotation, followed by Drawing Tools. Every contextual screenshot reviewed shows an existing rectangle with eight selection handles. The FAQ separately describes selecting a line/arrow to adjust its ends. This establishes selected-annotation editing as a supported activation path.

**Not verified:** whether merely choosing a drawing tool, beginning a new drag, or completing a new shape automatically opens/retains Drawing Tools; whether the context appears for every annotation subtype; whether blank-page click, Escape, permanent-tab switching or selection changes dismiss it. The article does not demonstrate those transitions. Do not equate absence of evidence with proof that creation mode never activates the context.

**Exit is visibly confirmed**, but its effects on selection, active creation tool and return tab are not demonstrated by the screenshots. A future implementation must record an explicit application policy or obtain a matching transition reference before claiming native-equivalent dismissal. Exit must not delete an annotation, close the document or silently commit changed properties.

Current first-release `areaTool` is an active creation-tool choice, not a selected persisted annotation. The existing overlay drag preview is not an annotation selection. The engine returns modified PDF bytes; the current callback does not establish a selected annotation identity. Therefore **do not activate a selected-annotation Drawing Tools context merely because `onAreaTool({kind:'rectangle',...})` ran**. That would misrepresent a creation-mode flag as a real selected object.

## Visible hierarchy and known controls

Nine root controls are visible in this reference profile. Native group captions are absent. The following partitions describe separators/relationships for the audit only; they are not public group names to invent.

| Descriptive partition | Exact visible controls | Verified options / state |
| --- | --- | --- |
| Navigation | Pan; Select | Native buttons; actual existing pan may be reused through a callback. Persisted-annotation selection requires its own genuine selection model. |
| Shape appearance | Fill Color; Border Color | Both have palettes. Fill Color: No Fill; Theme Colors; Standard Colors; More Colors...; Eyedropper. Border Color: Automatic; Theme Colors; Standard Colors; More Colors...; Eyedropper. |
| Stroke | Dash Type; Width | Graphical dash/style gallery; numeric width spinner in pt. Neither exact dash arrays nor width bounds/step are established. |
| Line endings | Begin Arrow Type; End Arrow Type | Both are visibly disabled for the selected rectangle. The guide says line/arrow annotations support start/end choices; exact ending galleries remain unknown. |
| Dismissal | Exit | Visible native control; exact return/selection/tool-state transition remains unverified. |

Article aliases: Fill → Fill Color; Outline Color → Border Color; Line Style → Dash Type; Line Width → Width; Start/End → Begin Arrow Type/End Arrow Type. Preserve these as repository cross-references, not duplicate public controls.

Palette swatches are visible, but exact theme definitions, RGB values, transparency behavior, color-dialog contents and eyedropper implementation are not established by the article. Do not import a Docs palette or the Form Editing palette as proof of this one. More Colors... differs from the Form Editing screenshot's Other Colors(M)... label. No Fill and Automatic are distinct source-confirmed choices; do not silently make them synonyms.

The nine stroke thumbnails establish nine visible gallery rows, not their complete semantic names, serialized dash sequences, supported border styles or the behavior of cloud-like rows. Do not manufacture labels such as Dash Dot Dot or PDF border-effect parameters from visual guesswork. The spinner's value 1pt is a pictured state, not evidence that every document defaults to it or that only integer widths are valid. In particular, do not copy Form Editing's separately evidenced 1pt–12pt menu into this Width control.

## Root integration design — proposed, not implemented

- Root owns a document/source-scoped contextual selection state. A future selected-shape context needs document ID, page, validated annotation identity and source identity, distinct from an active drawing-tool state. A stable PDF indirect reference or validated readback identity is preferable to a screen rectangle alone. Annotation readback/hit-testing/selection is not supplied by this audit.
- Keep all ten permanent tab IDs/order unchanged. A source-matching contextual Drawing Tools tab can appear before Adigun AI while the relevant selection/context is active. The native screenshots support its contextual/before-AI relationship; their different permanent order must not replace the owner's order.
- Do not persist transient object/source identities into project data as though they were actual PDF annotations. Source replacement, page removal, document closure and undo/redo must invalidate or genuinely revalidate the selected annotation before property commands can act.
- Preserve synchronous per-document busy checks, source/alive async checks, pointer-owner/disabled guards and central zoom profile. Context inspection or dismissal must not reroute a pending creation drag or clear a valid binary history.
- Until genuine selection/property engines exist, inspectable clean feature/settings surfaces may expose only verified choices, with property application disabled. Do not fabricate selection handles, modified appearances or saved PDF metadata to imply support. Keep implementation-status prose in the repository, not public panels/tooltips.
- Native Exit callback and selection-context lifetime belong to root coordination. A documented provisional return to Comment and clearing a local inspection context would be an application policy, not confirmed WPS dismissal behavior.

## Acceptance and unresolved evidence

Before runtime wiring, obtain or explicitly record gaps for: activation immediately after choosing/drawing a shape, deselection/Escape/Exit transitions, line-versus-arrow ending menus, full stroke semantic choices, width validation and precise color pickers. Do not claim exact parity while these remain unresolved.

For any future isolated visibility component, test at 2027, 1440 and 1024 pixels: native labels/order, caption absence, accessible controls, menu/gallery keyboard traversal, popup bounds, disabled rectangle arrow controls and actual Exit callback. A local harness must preserve all ten permanent tabs and compare actual source bytes, saved baseline, page/view state and nonempty binary history before/after inspection. This is separate from integrated-site acceptance.

A later real selected-annotation editor additionally needs independent-reader evidence of unchanged page streams, annotation dictionary/appearance changes for the intended object only, immutable binary history, correct zoom/rotation hit-testing and stale-source/selection rejection. Area creation, text-selection markup and a generic fake properties panel cannot stand in for that engine. No new runtime or engine work is authorized by this document.
