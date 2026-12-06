# Original PPTX retention contract

`pptx-source.ts` retains the exact original input independently of the editable slide representation. It does not import, render, repair or regenerate a deck.

- `PptxSource = {format:'pptx-base64-v1', sourceName:string, byteLength:number, data:string}`.
- `makePptxSource(bytes,name)` validates bounded package identity and encodes a copy.
- `isPptxSource(value)` returns false for invalid native metadata, noncanonical data or invalid package identity.
- `decodePptxSource(source)` returns newly decoded, validated original bytes. These bytes are not the edited presentation.
- `assertPptxSourceBytes(bytes)` exposes the same transport/identity check when needed.

Limits: original compressed bytes at most 16 MiB; source name nonempty, at most 1024 characters, without control characters. Existing Office ZIP limits remain: 4096 entries, 64 MiB total declared expansion, 8 MiB per extracted part and 24 MiB cumulative extracted reads. Identity XML additionally has node/depth limits. The helper resolves the custom main presentation path through package relationships, checks standard PPTX content type/PresentationML root and CRC-checks the identity XML parts. Unsupported media/other parts are retained byte-for-byte without being decompressed merely for retention; validation of slide/rendered-part contents belongs to the actual importer.

Native integration belongs to root: optional `FileDoc.pptxSource`, valid only for `kind:'slides'`. Native JSON serialization must keep the entire source. An explicitly named original-download action should use `decodePptxSource`; an edited PPTX export must use the actual exporter and must not silently return the original as if edits were preserved.

A 16 MiB source encodes to roughly 22.4 million base64 characters. This can exceed browser localStorage quotas. Storage failure must retain the open project and permit a real native-file download; do not report a browser save that failed. This module has no storage, file-dialog, network or download side effects.

The XML identity check uses browser `DOMParser`, as does the coordinating importer. Node-only callers/tests must provide a real XML parser environment; absence is a validation failure, not an accepted unparsed original. Type checking and helper tests cover a genuine PptxGenJS deck, exact native JSON roundtrip, custom main paths, unknown original binary parts, package-type/relationship/XML/CRC failures, canonical encoding/byte length and budgets. Root owns actual FileDoc/native-save/download integration tests.
