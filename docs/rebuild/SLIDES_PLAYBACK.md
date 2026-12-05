# Slides start and playback commands

Home → From Current Slide, Slide Show → From Current Slide and the status-bar Play Slideshow control start the selected slide. Slide Show → From Beginning and F5 start slide one. Shift+F5 starts the selected slide. Playback uses the active presentation's real title/content fields and light/Dark Tech color policy in a full browser-viewport 16:9 stage.

Arrow Right/Down, PageDown, Space and Enter advance; Arrow Left/Up, PageUp and Backspace go back. Home/End jump to the first/last slide. Prev/Next buttons are disabled at their actual boundaries. Space/Enter on a focused button activate that button normally. Escape and Exit return to editing. Tab stays within playback controls and focus returns to the initiating control or a connected editor/thumbnail fallback. F5 does not reload the browser while playback is open. Other dialogs suppress the presentation-start shortcut.

Playback changes the document's session-only slide selection. It does not change slide content/notes, save the project, clear dirty state or write browser storage. The existing native/PPTX save workflows remain separate.

This completes the tested start/navigation subset, not the whole Slides ribbon: the Home split-dropdown, Presenter View, Set Up Slide Show, native multi-display/fullscreen features, animations/transitions, rich slide objects and exact WPS visual parity remain open. The stage fills the browser viewport; no operating-system fullscreen or second-monitor behavior is claimed.

Actual Chromium coverage includes both start positions from their ribbon commands, Home/footer entry, F5/Shift+F5, navigation/clamping, disabled buttons, Tab containment, focus return, Escape/button exit, 1440×1000 and 1024×768 geometry/screenshots, unchanged stored data and comparison of a downloaded native presentation after playback with its original slide data. The existing export reader independently validates the real PPTX. CI and exact live-delivery gates remain required before publication.
