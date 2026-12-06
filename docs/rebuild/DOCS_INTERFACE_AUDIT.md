# Docs interface audit: supplied ribbon references

This audit uses actual Chromium at **2027 × 1000**, **1440 × 1000** and **1024 × 1000**. All nine ordered Docs tabs are inspected: Home, Insert, Page Layout, References, Review, View, Tools, Premium and Adigun AI. It does not declare exact WPS parity or turn unsupported commands into working features.

## Confirmed defects and bounded fixes

- The native Home font family/size fields were also clipped: a higher-specificity generic grid rule overrode their intended column spans, leaving roughly 40 px input fields. Explicit scoped spans and 160/70 px field widths prevent truncating family names and point sizes. Native popup captures exposed this defect; group-count and wrapper-boundary checks alone missed it.
- At the reference width, Page Layout had **2,239 px of ribbon content in a 2,025 px viewport**. Four unstyled margin fields occupied a single wide row; the Page setup group alone was 1,222 px. The supplied reference shows Top/Bottom above Left/Right. A genuine two-row grid, readable unit labels, numeric fields and single real Margins/Orientation/Size dropdowns reduce this group to approximately 701 px. All controls remain reachable and reference-width overflow is removed.
- The References Footnote/Endnote Separator label required 87 px but its label box allowed only 76 px. A scoped button/label width prevents text from crossing its bounds. Previous/Next footnote/endnote, caption/index pairs and View zoom/window controls now use the visible stacked pattern from the supplied references.
- View checkboxes previously showed generic document glyphs and placed the check square after the label. The reference shows checkbox-first rows with no extra glyph. The visual order is corrected while retaining the genuine checkbox roles, labels and behavior.
- Many known conventional References, Review, View and Tools commands displayed the same generic document icon. They now use semantically appropriate available Lucide glyphs. This is not a claim that Lucide paths are pixel-identical to proprietary reference glyphs.
- The shared File flyout did not dismiss on Escape at any of the three tested widths. A small UI-only hook now manages initial focus, Arrow/Home/End navigation, Escape restoration, Tab/outside dismissal and accurate expanded/controlled-region state. Clicking a File action closes the flyout before invoking the unchanged action. Existing native button roles remain intact. Full-screen Escape yields to the File flyout rather than exiting the workspace first.

## Evidence and regression scope

Run `node --experimental-strip-types tests/browser-docs-interface-audit.mjs` in `ui-rebuild/` after a build. It is included in `npm run test:browser`. Without DOCS_URL it starts and cleans up its own assigned port 4174 preview; browser launch is inside the cleanup guard.

The audit records **27 tab captures**, **42 known menu inspections across the three widths**, native option metadata and native-opening screenshots at reference width, all known nested IDs, custom Shading/Borders/Page Color popovers and File flyout keyboard behavior. It checks whole-page overflow, control/group/caption boundaries, label widths, menu/popover viewport bounds and focus restoration. Document JSON must remain unchanged after inspection. Counts describe inspection scope, not feature parity.

Current generated captures and machine-readable geometry are under ignored `ui-rebuild/work/browser/docs-interface-audit/`; `report.json` contains the exact measurements. Narrow captures include ribbon tails where horizontal scrolling is needed. The initial defect measurements above were observed before corrections; that directory contains the latest rerun rather than a preserved before-image gallery.

## Remaining reference and product gaps

- The owner supplied ribbon crops, not complete opened dropdown/dialog references for every command or an identical-content whole-workspace reference. Only source-known nested choices are verified. Unseen dropdown internals, theme palettes, advanced style/shape galleries and platform-native popup appearance are not claimed complete.
- Source split/dropdown affordances whose menu choices are not supplied or implemented remain partial; this batch does not invent option menus to fill the gap.
- Lucide icon paths, font metrics, full title/header spacing, editorial group captions and platform-native select styling remain distinguishable from the reference. No automated pixel-difference score or exact visual match is claimed.
- File → New still opens the existing creation interface instead of the written specification's nested flyout. Shared quick-access controls and some unlabeled screenshot glyphs need further authoritative detail; this batch does not invent their meaning.
- Reference document modes and many conventional Review/References/Insert engines remain unavailable or partial. Disabled controls are not reported as working. See DOCS_COMMAND_STATUS.json for the separate functional audit.
- AI remains paused. Its required tabs/labels and Adigun branding are preserved; no assistant/service/generation work is included.

Root coordinates review, CI, merge and live verification. Local UI audit success is not a deployment claim or completion of the broader office-suite goal.

## Remaining shared chrome reconciliation

Later reference crops override the older descriptions of a white header and colored Menu button, whose header heights conflict (32 versus 34 px). The current Docs tabs are 14px and centered in remaining row space; their first wide-screen tab sits near x715 while supplied crops put it roughly x560–595. Reference font sizing/DPI remains unverified, so this audit does not claim exact shared-chrome parity. The known Quick Access buttons appear in Save/Print/Undo/Redo reference order, differing from the original written Save/Undo/Redo/Print; two additional glyph identities and dropdown contents are unresolved. The reference Share button is filled blue with a white sharing glyph; the current small outlined text button still needs a focused visual follow-up. A reference magnifier after the assistant entry has unverified behavior and was not replaced with an invented command.

[Official WPS Docs quick start](https://help.wps.com/d/2104741989660086273?entry=category) confirms that Quick Access is customizable, including optional New/Open/Export PDF; shape alone does not establish an unknown quick action. These remaining gaps are separate from the verified control-fit and focus repairs in this increment.
