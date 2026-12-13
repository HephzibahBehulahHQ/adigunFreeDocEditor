# Oval acceptance — exact integrated candidate

Test runtime: `d945e7972c7cf157743562e746b7f45440d5fa6b`, incorporating root's real current-account/authoritative-source binding. New browser/reader code is isolated in commit `1f0a3edb9e53eb76f2e62b4a7df284b8387b2dd6`; no shared runtime/gate edits were made by that commit. Evidence is local candidate evidence, not a later combined release or publication claim.

## Commands and dependencies

With the explicitly allocated exclusive slot, the following passed:

```sh
VITE_PRODUCT_TRIALS=true npm run build
PDF_OVAL_ACCOUNT_REQUIRED=1 node --experimental-strip-types tests/browser-pdf-oval.mjs
node --experimental-strip-types tests/browser-pdf-oval-guards.mjs
python3 tests/validate-pdf-oval.py
node --experimental-strip-types --test src/pdf-oval.test.ts src/pdf-area-annotation.test.ts
```

The integrated browser owns a fresh native-account server fixture unless PDF_URL is supplied. Required account mode rejects external PDF_URL and requires the production-trials build. It uses the existing application Worker lease protocol through local fixture transport; no real registration email or paid service is involved. The guard browser starts Vite on4188 unless PDF_DEV_URL supplies an existing source server. The independent reader must run AFTER both browsers because it also validates the guard's genuine own-busy PDF output. Node/Chromium and independent pypdf6.21.4 were used.

Root owns package/workflow gate registration. Existing readers/gates were not duplicated or edited.

## Actual browser/binary evidence

The integrated test opens a real three-page PDF already containing a note, rectangle and area highlight. It downloads original bytes and asserts identity with the input. Twelve actual-pointer Oval drags cover25/125/200% and0/90/180/270 degrees. Each verifies the elliptical preview, waits for completed source rendering and downloads the real edited PDF; counts increase from4 to15annotations. Actual captured pointer event coordinates and canvas bounds are retained for independent geometry checks. Pointer ownership remains real; no synthesized selection/annotation result substitutes for a drag.

Independent pypdf maps the fixture's crop/media/UserUnit/intrinsic+view rotation geometry itself and checks each newly downloaded Rect within0.01point. It checks standard `/Circle`, printable flag, solid border/stroke, four inset cubic quadrants, no fill/raster XObject, original page streams and original annotation dictionaries/appearance streams. Undo/redo restore exact bytes; native JSON contains those actual source bytes; native and laptop reopens yield identical downloaded PDFs.

Cancellation checks cover Escape, pointercancel, lost capture, blur and changed view with no binary/history edit. Required production-account mode expires the actual native guest lease during a held drag, verifies preview cancellation, disabled drawing and forced post-expiry event refusal, unchanged clean state and saved source bytes. This is actual integrated account-expiry evidence.

The separate realViewer harness verifies absent bindings/current permission/synchronous external-busy/blocked start refusal; legitimate self-busy completion; real asynchronous engine writes refusing replacement after permission/access-key/source/page/zoom/rotation/tool changes or unmount; and gesture invalidation on source/view/key/tool changes. It changes current policy/state from onBusyChange BEFORE the real engine await settles, rather than returning a fabricated result. Its output PDF independently contains the expected retained annotations plus a genuine Circle. This harness explicitly makes no account-authentication claim; production lease proof comes from the integrated test above.

All browser reports contain zero page errors. Nine focused/existing area units pass. Existing current guards/limits remain as specified in PDF_OVAL.md; no new editing/resizing/multi-page-move or exact native visual-parity claim is made.

## Existing regression evidence on the same build

All passed serially with their independent readers:

- Existing area annotation browser/reader (fresh native fixture, actual Highlight/Square, intrinsic/view rotation, pending navigation refusal).
- Existing PDF binary-history browser/reader (fresh native fixture, exact snapshots, native/laptop exports, source/page restoration and tab isolation).
- `PDF_FIND_ACCOUNT_REQUIRED=1` Find browser/reader (owned native fixture, expiry, held text extraction refusal and unchanged download bytes).
- `PDF_MOVE_ACCOUNT_REQUIRED=1` note-move browser/reader (owned native fixture, expiry/reauthentication, rotations, bounds, pointer cancellation, exact history and reopens).
- Existing Squiggly12case browser/reader (own native fixture, real pointer text selection, independent tight geometry and exact source/history/reopen invariants).

Ignored evidence directory: `/tmp/adigun-pdf-oval-acceptance/ui-rebuild/work/browser/oval/` contains report.json, guard-report.json, reader-report.json,12case PDFs, native/history artifacts and rotation screenshots. Other regression reports retain their existing names under `work/browser/`. Runtime source was unchanged during acceptance. Normal combined checks, publication and exact actual-origin verification remain root-owned and pending.
