# Rebuilt Studio account access

The production publisher builds `ui-rebuild` with `VITE_PRODUCT_TRIALS=true` and tests that exact artifact against the existing product account Worker before staging it. The default component-fixture build remains isolated from mandatory network access; this is a build-time test setting, never a URL, hostname, or local-storage entitlement bypass.

The landing page does not consume guest time. Entering `#studio` requests the existing product's server-signed, HttpOnly guest cookie. Its immutable 240,000 ms deadline survives reloads, reentry and other tabs. The UI deducts request time and uses the server's absolute deadline; a delayed or zero-lifetime response cannot unlock the workspace. On expiry the mounted Office workspace and portalled editing menus become inert. Files, document sessions and unsaved content are not unmounted or cleared. The account dialog remains accessible outside the gated workspace.

Accounts use this product's existing password proof, email code, RPC namespace and encrypted cookie service. Registration does not impersonate a signed-in session: the user then signs in with the product password and a new email code. Session status from other tabs is revalidated by the native endpoint, not trusted as an entitlement message.

A verified active lease continues offline until its original deadline. Reloading offline cannot prove a session, so editing remains locked with “Reconnect to verify access”; stored projects and server cookies are retained. The public SPA and local format engines are intentionally downloadable. This is not a claim that JavaScript is secret or that native account cookies support administrator revocation of individual sessions.

`tests/fixtures/native-account-server.mjs` runs the actual `cloudflare/account.mjs` in an isolated loopback child. Only provider email delivery and account RPC records are synthetic. Test keys, clock control and IPC never enter the staged/public artifact. The production-artifact browser check exercises native Office formats, expiry, an expired second tab, incorrect OTP, registration, real Worker session issuance and preservation of the same document after unlock.
