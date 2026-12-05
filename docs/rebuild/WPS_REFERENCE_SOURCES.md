# WPS behavior reference index

Reviewed 2026-12-05 for the owner's complete-ribbon requirement. These official behavior guides supplement the three owner-supplied specification files and Home/Insert screenshots. They are not implementation evidence. Do not copy proprietary assets or change AdigunFreeDocEditor branding.

## Reference precedence and unresolved variants

Use the owner's screenshots for the specified Slides arrangement and the original detailed requirements for module-specific commands. Official guides clarify command behavior and context. If a guide describes another version or mode, record the difference instead of silently substituting that interface. For example, the PDF guide names Start and Fill & Sign, while the owner's detailed PDF list starts with Home and uses a different tab order. The owner's Slides screenshot includes Premium although the general menu guide does not enumerate it. Premium menu contents, account entitlements and native-platform dependencies remain unresolved where no matching reference exists; do not fabricate them.

## Official sources

| Area | Source | Behavior to account for |
| --- | --- | --- |
| Slides menu bar | [Menu guide](https://help.wps.com/c/wps-slides-quick-start/2104502265578115074-wps-slides-menu-bar-feature-guide) | Tab switching, command availability, customization and ribbon keyboard control. |
| Slides ribbon | [Ribbon guide](https://help.wps.com/c/wps-slides-quick-start/2104502262931509250-wps-slides-ribbon-feature-usage-guide) | Grouped commands, dropdowns, object-sensitive tools and collapse/expand behavior. |
| Slides layouts | [Layout guide](https://help.wps.com/c/wps-slides-editing-collaboration/2104502309454729217-wps-slides-slide-layout-feature-user-guide) | Both ribbon and thumbnail-context entry; reflow must retain existing content. |
| Slides sections | [Section guide](https://help.wps.com/c/wps-slides-editing-collaboration/2087353558488408066-guide-to-adding-or-deleting-sections-in-wps-slides-collaboration-mode) | Presentation organization requires actual slide grouping, not a menu label. |
| Object actions | [Action settings](https://www.wps.com/academy/how-to-manage-action-settings-in-wps-presentation/1861472/) | Selected-object actions, activation triggers and slideshow navigation/audio behavior. |
| Embedded objects | [Object insertion](https://www.wps.com/academy/how-to-insert-objects-in-wps-presentation/1862106/) | Creation/import choices, linking, icon representation and subsequent editing. |
| Drawing arrangement | [Arrange tools](https://www.wps.com/academy/arrange-tools-in-wps-presentation/1861949/) | Layer ordering, grouping and rotation must change real objects. |
| Presentation batch tools | [Presentation tools](https://www.wps.com/academy/introduction-to-presentation-tools/1862119/) | Deck-wide typography changes and multi-slide image insertion need real model updates. |
| Docs workspace | [Docs quick start](https://help.wps.com/d/2104741989660086273) | Quick access, rulers, status/view controls, task pane and discoverable shortcuts. |
| Sheets workspace | [Sheets quick start](https://help.wps.com/d/2104459909831184386) | Context-sensitive groups, cell editing, worksheet navigation, status statistics and persistent pane state. |
| PDF ribbon | [PDF ribbon guide](https://help.wps.com/c/wps-pdf-quick-start/2080534340240166914-guide-to-using-ribbon-feature-in-wps-pdf) | Contextual PDF commands, dropdowns, tab switching and tooltip/shortcut behavior. |

## Engineering acceptance implications

- A selected-object command must operate on a persistent object model with selection, ordering and geometry. Static decorations and unsaved contenteditable fragments do not satisfy it.
- Layout changes need content-retention and undo/redo checks, plus persistence and declared-format verification.
- Native program actions and linked/embedded external objects require a genuine platform implementation where applicable. A web toast is not equivalent to executing the documented command.
- Membership information in WPS documentation does not define Adigun subscription pricing or entitlements. Resolve the product's actual account/service behavior rather than simulating payments or membership success.
- A guide being reviewed does not mark its commands implemented. Track individual commands and actual-browser evidence through the acceptance process in RIBBON_ACCEPTANCE.md.
