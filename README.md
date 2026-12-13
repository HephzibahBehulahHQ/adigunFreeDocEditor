# AdigunFreeDocEditor

A browser office suite with four editors: Docs, Sheets, Slides and PDF. The current application is the React workspace in `ui-rebuild/`, served at `/` and `/rebuild/`. Documents open in shared tabs; `#studio` selects the editing view. Earlier editor HTML addresses redirect to the current module hubs.

Fresh workspaces contain **zero preloaded Recent files**. The Templates hub offers **five blank creation cards**, including the retained AI Slides interface. Four quick creation shortcuts also create blank documents; they are not populated project examples. AI development and additional standalone Tools development are paused. Seven of the 16 catalogued tools are available: Merge, Split, Archive, Compare, Markdown/HTML, QR/barcode and Metadata.

The application supports bounded DOCX, XLSX, PPTX and PDF workflows, rather than complete Office or WPS compatibility. Visible menus include unavailable operations. See [capabilities and limits](docs/FEATURE_MATRIX.md).

## Development

Use Node.js 22 and npm. Install the root and frontend lockfiles with `npm ci` and `npm --prefix ui-rebuild ci`. Root commands are `npm run dev`, `npm run build`, `npm run build:production`, `npm run stage` and `npm test`. Frontend unit/DOM and browser suites remain available separately. See [development](docs/DEVELOPMENT.md) before running the suites.

## Privacy and deployment

Browser persistence is encrypted and scoped to the current account or Guest identity. Signed-in keys stay in memory. Legacy browser records are untouched and are never automatically assigned to an account. See [security and privacy](docs/SECURITY_AND_PRIVACY.md).

The production host is <https://adigunfreedoceditor.hephzibahbehulah.com/>, served by the configured Cloudflare Worker. GitHub Pages is not a supported deployment path. See [deployment](docs/DEPLOYMENT.md), [architecture](docs/ARCHITECTURE.md), [repository inventory](docs/REPOSITORY_INVENTORY.json) and [third-party notices](docs/THIRD_PARTY_NOTICES.md).
