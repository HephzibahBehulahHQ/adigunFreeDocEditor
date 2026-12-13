# PDF Oval — guarded bounded candidate

Owner authority: `specifications/workspaces.txt` Module4 Comment specifies Shapes (Rectangle, Oval, Arrow). Existing command `pdf-shape-oval` now uses the area-overlay/annotation pipeline. Queued Squiggly is not merged into this isolated candidate.

## Binary behavior and bounds

A genuine drag writes standard `/Circle`, Rect, blue color, printable flag, solid border and an unfilled vector Form appearance. Four cubic segments approximate an ellipse; stroke is `min(2,width/4,height/4)` inset by half its width. Control points and paint stay inside the Rect. Preview/label/hint identify Oval. Existing minimum1PDF-unit bounds,4CSS-pixel drag threshold, crop/page bounds,500annotations/page,8MiB,200pages and20000parsed-object limits remain. Original streams and prior notes/rectangles/highlights remain intact. No raster flattening, editing/resizing or full native visual parity is claimed.

## Guard contract and root-only integration

Oval defaults to refusal without BOTH `ovalAccessKey` and `canCreateOval`; rectangle/highlight/note behavior remains unchanged. `main.tsx` was not edited.

At pointer start the viewer captures exact source object/document/page/zoom/rotation/access key/tool/color/generation. Existing overlay pointer ownership, Escape/blur/capture cancellation, mapping checks, scope cleanup and pending-task ownership apply. Before source publication it rechecks every identity, alive/exact pending owner and CURRENT permission. Source/view/access/tool changes invalidate generation. Rejected/stale work calls no source/history mutation callback.

`canCreateOval(ownsPending:boolean)` receives false at gesture authorization: root must consult its synchronous PDFbusy ref before blocked props arrive. It receives true only within the exact owned pending task so that operation's own busy signal can coexist with commit. Current account/source policy MUST apply in both phases. Key must exclude self-generated PDFbusy; current `settingsEpoch` excludes it and already invalidates source/view/account/modal changes. A dedicated equivalent key is also valid.

Suggested root-only `PdfSourceViewer` binding:

```tsx
ovalAccessKey={String(settingsEpoch)}
canCreateOval={ownsPending => {
  const current = coreSettingsAccess.current.doc;
  const source = doc.pdfSource;
  const authoritative = pdfSessions.current.get(doc.id)?.source;
  return !!source && current?.pdfSource === source &&
    canUseCoreSettings(doc.id, 'pdf') &&
    (!pdfBusyRef.current.has(doc.id) || ownsPending) &&
    (!authoritative || (authoritative.data === source.data &&
      authoritative.pageCount === source.pageCount));
}}
```

Do not reuse Find's busy-sensitive callback unchanged: it rejects Oval's own completion. No production account/access success is claimed before root integration and actual acceptance.

## Local evidence

Nine focused/existing area units pass: standard Circle, four bounded cubic segments including1x1/narrow-wide regions, unchanged input bytes, retained note/rectangle/highlight, invalid/outside regions,500annotation refusal, every guard identity, absent bindings, current permission refusal, stale task/unmount and owned-busy phase. TypeScript passes.

`node --experimental-strip-types tests/pdf-oval-fixture.mjs` creates real original/edited PDFs; `python3 tests/validate-pdf-oval-fixture.py` independently verifies subtype/Rect/color/stroke, four ellipse quadrant endpoints, bounded curves, no fill/raster, unchanged original page streams and retained annotation appearance streams. Artifacts: ignored `ui-rebuild/work/pdf-oval-unit/`. This is engine evidence, not browser/account/live evidence.

## Root integration and subsequent evidence

The later integrated candidate passed actual browser/account/independent-reader acceptance; see [PDF_OVAL_ACCEPTANCE.md](PDF_OVAL_ACCEPTANCE.md) for exact runtime, commands, evidence and remaining delivery gates. The original isolated engine milestone did not itself claim that acceptance.

For future combined-release verification: After root binding and allocated slot: production-trials build; actual pointer drags at25/125/200% and all quarter turns; real downloads with independent crop/UserUnit/view geometry, counts/vector/stream checks; exact undo/redo/native/laptop reopen; cancellation, stale source/view/access/task, switch/close/lost capture; no-binding refusal; lease expiry and pending permission loss without source/history publication. Check self-busy success separately from external-busy refusal. Existing rectangle/note/highlight/markup/Find/history regressions remain required as root chooses. Root alone integrates shared bindings, publishes and verifies live delivery.
