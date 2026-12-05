# Expanded office ribbons

The owner requested complete visible menu hierarchies for the existing fresh rebuild. The four editor adapters replace the shortened ribbon, retain the shared document tabs, and use Adigun AI branding. Accounts are unchanged.

| Editor | Tabs | Command placements, including nested choices |
| --- | ---: | ---: |
| Docs | 9 | 276 |
| Sheets | 10 | 263 |
| Slides | 11 | 291 |
| PDF | 10 | 107 |

These counts describe the declared inventory, not completed engines or exact current-version WPS parity. Docs includes three written-spec additions beyond the screenshot baseline. Supplemental Sheets/PDF Tools/Premium entries and unverified submenu reference details are identified in the module inventories. Every declared submenu is tested in actual Chromium; unsupported leaves remain explicitly unavailable. No artificial AI output or conversion success is generated.

The shared renderer supplies keyboard navigation, nested menus, split primary actions, outside/Escape dismissal, visible disabled reasons and accessible toggle state. Font fields remain native editable selection controls. Dropdown placement and compact group geometry have isolated actual-Chromium regression checks.

Existing real editing engines remain connected: Docs formatting/clipboard/styles/find/dialogs/page geometry, Sheets arithmetic/clipboard/history/fill/sort/filter/find/duplicates, Slides selected text formatting/alignment/new slides/playback and supported editable shapes, PDF source navigation/rendering and supported binary page edits. Spreadsheet native quick actions are explicitly supplemental, outside inventory counts, to retain existing editing workflows.

This increment also adds five bounded editable slide vector shapes with movement/eight resize handles/style/layers, history, native save and real PPTX export; and PDF blank-page insertion, page deletion, rotation, fit/hand navigation and PNG/JPG page download. See module documents for restrictions (including no PDF undo and incomplete PDF form/signature fidelity).

Verification uses inventory unit tests, original compiled editing/persistence workflows, eleven sequential actual-browser workflows, and independent Office/PDF readers. Source-only inventories never count as a functioning feature. Production source and exact assets must be verified before reporting the increment live.

Delivery tracking: [PR447](https://github.com/HephzibahBehulahHQ/adigunFreeDocEditor/pull/447) and the pre-upload marker correction [PR448](https://github.com/HephzibahBehulahHQ/adigunFreeDocEditor/pull/448). Target runtime source is `907eb6031157cea2f728156ed18658db2779ec6c`. Consult the [production workflow](https://github.com/HephzibahBehulahHQ/adigunFreeDocEditor/actions/runs/47569084162), specifically its final exact-release gate, for the delivery outcome; the [main validation](https://github.com/HephzibahBehulahHQ/adigunFreeDocEditor/actions/runs/47569084210) checks the combined merged source. Do not equate an upload with final verification. The original eb9ed3b upload lacked two markers and its final gate failed; the corrective staging guard checks markers before upload and leaves the live gate intact.

Local evidence: 317 engine/reader tests, all19 compiled application workflows, all11 Chromium workflows (including allfour catalog inventories), and independent DOCX/PPTX/PDF readers. A controlled missing-marker fixture refused staging before an output directory was created. Combined local export artifact: `slides-pptx-BgZYt2NN.js`,377439 bytes, SHA256 `04d1470f057a968b23a1a6ec2d8f6b5d215d98e90768fd52bd422fadec4c127e`. Delivery requires an exact live comparison against this build; inspect the production gate and PR evidence for its outcome.
