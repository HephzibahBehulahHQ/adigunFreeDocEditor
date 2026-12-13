# Architecture

## Application

`ui-rebuild/src/main.tsx` composes a shared Home/Workspace shell, four conventional editors, module hubs, Tools and the retained AI Slides interface. It uses React, TypeScript and Vite. Documents share a tab strip; `#studio` identifies the editing view. The `module` query accepts `docs`, `sheets`, `slides`, `pdf` and `tools`.

Docs uses TipTap/ProseMirror. Sheets maintains cells, formulas, formatting and bounded workbook models. Slides combines editable text/shapes and supported imported scene objects. PDF uses PDF.js rendering and bounded PDF editing/export helpers. Format parsers, writers and source-retention models live beside their tests in `ui-rebuild/src/`.

## Identity and storage

`PrivateWorkspaceGate.tsx`, `private-workspace-storage.ts` and account helpers bind the mounted workspace to an owner. Account API storage identities are distinct from UI labels. Persistence encrypts private payloads; owner changes invalidate pending work and replace editor instances. See [privacy](SECURITY_AND_PRIVACY.md).

## Server and assets

`cloudflare/index.mjs` routes `/api/account`, `/api/bot` and `/api/cloud-config` to their server modules, and serves generated assets through the `ASSETS` binding. `/` and `/index.html` serve the rebuilt entry with a `/rebuild/` base. Earlier module HTML paths redirect to current query-based hubs. `scripts/stage-account-preview.mjs` and `scripts/stage-rebuild.mjs` assemble deployment assets.

`wrangler.toml` defines preview and production Worker environments. The production custom domain uses the Worker, not GitHub Pages. Account/provider credentials belong in server configuration. Existing AI endpoints are preserved, while further AI development is paused.

The generated [repository inventory](REPOSITORY_INVENTORY.json) records source and catalog counts. Counts do not establish format fidelity or functional parity.
