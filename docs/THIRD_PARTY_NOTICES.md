# Third-party notices

The current application uses npm dependencies rather than the retired vendored editor bundles. Exact resolved versions and transitive dependencies are recorded in the root and `ui-rebuild/package-lock.json` lockfiles. Preserve applicable upstream copyright and license notices when redistributing compiled assets.

| Dependency family | Purpose | Upstream license |
| --- | --- | --- |
| React / React DOM | Application rendering | MIT |
| TipTap / ProseMirror | Structured Docs editing | MIT |
| Lucide | Interface icons | ISC |
| Vite / Tailwind CSS | Build and styling | MIT |
| TypeScript | Type checking | Apache-2.0 |
| PDF.js (`pdfjs-dist`) | PDF viewing | Apache-2.0 |
| `pdf-lib` | Supported PDF writing | MIT |
| PptxGenJS | Supported PPTX export | MIT |
| `fflate` | ZIP processing | MIT |
| DOMPurify | HTML sanitization | Apache-2.0 OR MPL-2.0 |
| Marked / Turndown / GFM plugin | Markdown/HTML conversion | MIT |
| `qrcode`, JsBarcode, jsQR | QR/barcode workflows | MIT |
| `browser-fs-access` | Local file access | Apache-2.0 |

The browser file-access license is distributed at `ui-rebuild/public/licenses/browser-fs-access.LICENSE.txt`. Bundled dependencies retain their own notices; consult the installed package license files for the full terms and licenses of transitive packages. This table is an orientation, not a replacement for those terms or an assertion that every package shares one license.

Development/test tools, including Playwright, JSDOM and independent file readers, have their own licenses. WPS and Microsoft Office names identify compatibility/reference targets, not affiliation or endorsement. Do not copy proprietary product code or protected assets.
