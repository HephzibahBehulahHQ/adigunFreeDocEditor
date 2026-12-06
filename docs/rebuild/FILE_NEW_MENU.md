# Shared File → New menu

File → New exposes Docs, Sheets, Slides and PDF in a nested menu across all four editors. Selecting a module creates it through the existing shared workspace flow without the creation modal. Keyboard Right opens the submenu; Up/Down/Home/End navigate it, Left/Escape returns to New, and a second Escape closes File. Existing save and outside/Tab dismissal remain intact.

Validation: TypeScript/Vite build and actual Chromium browser-file-menu.mjs passed across all four editors, including submenu creation and unchanged saved content during navigation. This does not claim complete WPS File-menu parity.
