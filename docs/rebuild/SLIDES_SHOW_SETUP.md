# Source-backed Slide Show Setup draft

This visibility-only increment uses the existing Slide Show → Set Up Slide Show command. The new settings body has no editor, playback, device, model or history callback; shared Apply remains disabled.

## Authoritative field/order evidence

The official [Academy guide](https://www.wps.com/academy/how-to-set-up-a-slideshow-in-wps-presentation/1861469/) explains the fields, and its [dialog GIF](https://res-academy.cache.wpscdn.com/images/47405177618810c8218e9c7f47602084.gif) was inspected directly (frame 15). The screenshot confirms this two-column order:

| Left | Right |
| --- | --- |
| Show type | Show slides |
| Show options | Advance slides |
| Multiple monitors spans both columns | |

Confirmed controls: two show types (speaker and kiosk), All/From–To/Custom show, looping, pen color, Show Without Animation, manual/timed advance, display selection, advanced monitor settings and presenter view. These are 16 body controls. The source does not establish a third windowed show type; none is invented.

Custom-show choices, detected monitors, advanced monitor settings contents and the native pen-color palette are unprovided. Their operations/choice controls stay disabled or unpopulated. A standard RGB draft picker does not claim to reproduce the unknown native palette. Draft defaults are not read from or saved to presentation preferences. Changing any draft does not configure playback, numbering, devices or animation suppression.

The 2021 official example establishes the recorded groups/fields, not exact current-version dialog chrome. The shared clean inspection wrapper retains its own disabled Apply/Close controls. This does not claim a complete native-dialog or WPS parity match. Existing playback and all frozen header/context/Font/Paragraph/Page Setup increments remain unchanged; background, Style and Layout processing stays held. Main/shared-renderer/model/history files are not changed.

Local verification uses unchanged shared renderer `26a6310` (including keyboard correction `f579eef`), excluded from this commit. Root alone coordinates CI, merge, publishing and live verification.

Fresh local validation: production build and source-reference test pass. Standalone Chromium checks pass at 2027×1000, 1440×1000 and 1024×650: all 16 controls, source group ordering, group/viewport bounds, native radio/number/checkbox keyboard behavior, disabled/unpopulated unsupported operations, clean labels, Escape/button close and exact trigger focus restoration. Saved native data and Undo/Redo availability remain unchanged, inspection does not start playback, and the existing real From Beginning slideshow still opens/closes afterward. The existing eight visibility/settings/history-isolation browser checks also pass. Three screenshots and the report are under `ui-rebuild/work/browser/slides-show-setup/`. The command's processing remains unavailable; no completed-engine count is increased. The Set Up Show toolbar dropdown (manual/auto) and further matching-version surrounding ribbon details remain separate gaps.
