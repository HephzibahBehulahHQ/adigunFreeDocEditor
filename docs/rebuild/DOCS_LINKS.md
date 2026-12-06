# Docs link insertion

Insert → Link can use a web/email/telephone address or an existing named bookmark. Invalid schemes, empty URI destinations, malformed web URLs and control characters are rejected before editor/history mutation. Supported addresses are http, https, mailto and tel, up to 8,192 characters; URL syntax validation does not assert remote reachability.

Leaving display text empty preserves the selected text and its formatting. Providing display text retains active formatting. Bookmark names resolve to canonical existing targets; missing targets fail. Each genuine link change has an isolated undo boundary, separating typing on either side. Native HTML and real DOCX internal/external hyperlink export remain supported by the existing implementations.

The original specification supplies Insert → Link, not an opened dialog screenshot. The destination selector is an accessible conventional interface; exact WPS modal geometry and complete advanced hyperlink options are not claimed. No remote service or AI work is included.

Evidence: `src/docs-links.test.ts`, existing `tests/docs-engine.test.mjs`, actual Chromium `tests/browser-docs-links.mjs`, native and real DOCX downloads. The browser test is included in `npm run test:browser`, starts its own assigned 4174 preview when DOCS_URL is absent, and closes browser/server in finally. Root owns CI/merge/deployment verification.
