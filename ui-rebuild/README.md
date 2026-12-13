# Current frontend

This directory contains the production React/TypeScript/Vite application, not a review mockup. Root and `/rebuild/` serve this workspace. Four conventional editors share file navigation, tabs, account controls and encrypted browser persistence.

From the repository root, install with `npm --prefix ui-rebuild ci`. Use the root `dev`, `build`, `build:production` and `stage` commands. Frontend checks are `npm --prefix ui-rebuild test` and `npm --prefix ui-rebuild run test:browser`; compiled interaction tests require an appropriate build first. Browser/account production profiles have additional requirements documented in the workflows.

Fresh Recent lists are empty. Synthetic feature fixtures live under `tests/fixtures/` and require explicit opt-in; they are not production defaults. Preserve unseeded privacy tests and real Worker account tests.

See [development](../docs/DEVELOPMENT.md), [capabilities](../docs/FEATURE_MATRIX.md), [privacy](../docs/SECURITY_AND_PRIVACY.md) and [inventory](../docs/REPOSITORY_INVENTORY.json). Source catalogs measure interface placements, not implemented functionality.
