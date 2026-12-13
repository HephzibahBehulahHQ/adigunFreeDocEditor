# Development and verification

Use Node.js 22 and the committed npm lockfiles. From the repository root:

```sh
npm ci
npm --prefix ui-rebuild ci
npm run dev
```

Root `build` creates the development-profile frontend, `build:production` creates the production account profile, and `stage` assembles Worker assets. Root `test` checks the server. Frontend commands remain separate:

```sh
npm --prefix ui-rebuild test
npm --prefix ui-rebuild run test:browser
```

Build before compiled DOM/browser suites. Browser tests require a compatible Chromium executable; use the repository workflow's exact environment variables and Node flags. Production account profiles require the production build and real local Worker fixtures. Independent format readers and artifact verifiers have their own inputs; do not treat a unit run as completion of these checks. Python and pinned reader dependencies are required where specified by the workflow.

`ui-rebuild/src/*.test.ts` covers pure/model behavior. `ui-rebuild/tests/` contains engine, compiled DOM, browser, account/privacy and independent-reader checks. Feature tests explicitly opt into synthetic encrypted fixtures. Fresh privacy contexts stay unseeded; native account tests preserve real backend responses.

Serialize expensive builds/browser runs when sharing a worktree or machine. Do not overwrite the artifact being tested, manually alter compiled bundles, or skip assertions to obtain a passing result. Run checks appropriate to each change and all mandatory release checks before publication. Record actual failures and pending checks accurately.

Regenerate the source inventory with `node scripts/repository-inventory.mjs` according to that script's usage. Review [REPOSITORY_INVENTORY.json](REPOSITORY_INVENTORY.json) alongside [capabilities](FEATURE_MATRIX.md); structural counts are not functional acceptance evidence.
