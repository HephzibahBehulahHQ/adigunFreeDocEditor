# AdigunFreeDocEditor development brief

Use the current production tree as the baseline. The suite has four editors and five application pages. Preserve the public Overview and same-window Studio route, grouped desktop navigation, a scrollable mobile drawer and the production account control.

Preserve browser-local editing and supported DOCX, XLSX, PPTX and PDF workflows. Treat each format as a defined compatibility subset. Check existing import and export behavior before changing it. Keep AI requests explicit and credentials server-side.

Use the existing lockfile, build scripts, test suite and deployment workflows. For each change, exercise the affected editor from its normal entry point, validate relevant file round trips and report any verification gaps. Update the README and feature matrix when supported behavior changes.
