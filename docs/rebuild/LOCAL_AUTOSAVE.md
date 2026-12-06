# Local AutoSave

The editor header has a real, accessible AutoSave switch for Docs, Sheets, Slides and PDF. It starts off each session. Enabling it debounces changed document files for one second, then writes the complete editable file collection to the existing `adigun-rebuild-files` browser storage key. This is local browser persistence; the header continues to say “Not uploaded”.

Only a successful storage write updates saved baselines and clears matching document dirty indicators. It commits pending Sheets/Slides history groups without deleting undo history. Disabling AutoSave or unmounting cancels pending writes. Changed file/dirty-state identities invalidate stale timers. Storage failures turn the switch off and retain open unsaved work, with a Save As instruction. Independent Tools work is not marked saved by document AutoSave.

The preference is session-only and is not included in native files. This adds no AI integration or remote service. Browser storage remains limited by browser quota and can be cleared by browser settings; Save As is the independent editable-file download workflow.

Publishing remains subject to successful free GitHub checks; no spending or account settings are changed. This increment is based on the pending ribbon-layout change and must not be described as live before deployment verification.

Validation: TypeScript/Vite production build passes. Actual Chromium checks cover default-off behavior, persistence and dirty-state clearing, cancel-on-disable, latest-snapshot debounce, injected browser quota failure and reload. The shared Home/Insert ribbon geometry and genuine popup workflow also pass at 2027, 1440 and 1024 pixels. These checks do not establish full WPS parity or successful publication.

The extended Chromium run also verifies real Sheets raw-cell and Slides title persistence, working undo/redo after AutoSave and recovery after reload. Nine checks pass with zero page runtime errors. PDF uses the same file persistence path, but this focused browser run does not separately exercise PDF binary editing.
