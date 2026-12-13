# Deployment

The canonical production host is <https://adigunfreedoceditor.hephzibahbehulah.com/>. `wrangler.toml` configures the Cloudflare Worker, custom-domain route, static assets and runtime bindings. GitHub Pages is not a supported deployment path.

Use the repository's configured workflow and existing credentials. Production preparation uses `npm run build:production` followed by `npm run stage`; generated assets live under `.wrangler/account-assets`. Do not commit generated output or introduce another publishing service. Cloudflare credentials and account/provider secrets belong in the configured secret stores, never browser bundles or documentation.

Required validation includes frontend unit/DOM/browser checks, independent format readers, production account profiles, privacy isolation, server tests and security checks defined by the workflows. Keep CodeQL and aggregate success gates intact. Failed, skipped, cancelled or missing required dependencies must not qualify as success.

After publication, verify the actual production root and `/rebuild/`, account access behavior, required runtime assets and exact tested build bytes using the repository verifiers. Redirected historical editor addresses must continue reaching the current module hubs. A successful build, merge or deployment job alone does not establish live acceptance.

Use free services only. Do not enable paid runners/services, raise spending limits or change billing to unblock release. Preserve the owner's private-repository requirement and avoid exposing private logs, keys or document content. Stop and report a genuine platform restriction rather than bypassing checks or fabricating deployment success.
