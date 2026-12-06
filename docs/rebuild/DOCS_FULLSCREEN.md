# Docs native full screen

View → Full Screen Mode uses the browser's real Fullscreen API for the complete application workspace. The same button exits. Native Escape updates its checked state; leaving Docs exits this application-owned full screen. Editing, undo/redo, navigation and save remain available. No document, native file or history property stores this session view state.

The command is unavailable when the browser lacks support. A denied browser request produces a real failure message; CSS-only enlargement is not reported as full-screen success. Another element's existing full-screen session is not taken over. Browser/user-activation policy and iframe permissions govern availability. WPS-specific distraction-free chrome behavior was not supplied in a reference and is not claimed.

Tests: `docs-fullscreen.test.ts` checks native calls, unsupported/detached/conflicting destinations and rejection. `tests/browser-docs-fullscreen.mjs` verifies actual Chromium full screen, real editing/undo, button exit, Escape, leaving Docs and browser-denial handling on the assigned preview port 4174. This follow-up is separate from the frozen bookmarks branch; root controls integration and deployment.
