# QR and barcode generator

The fresh tool generates genuine QR, Code 128 and EAN-13 symbols with editable inputs, actual SVG/PNG preview/downloads, colors, QR center mark and PNG widths 512/1024/2048. QR modes are HTTP(S) URL, literal Unicode text, Wi-Fi and basic vCard 3.0 contact. UTF-8 text files can be encoded literally. QR content is limited to 1024 UTF-8 bytes; Code 128 to 32 printable ASCII characters; EAN-13 accepts twelve digits with a computed check digit or thirteen validated digits. Other symbologies are not claimed.

QR uses H error correction and a four-module quiet zone. Each generated QR geometry passes a separate decoder before export. Colors require a dark foreground/light background and at least 4.5:1 contrast. Output sizes are actual encoded bytes/pixels. Barcode SVG and PNG output is independently decoded in browser/file checks. Encoded links/network credentials are not contacted by the application.

Insert chooses a real open Docs project or creates a new one. It inserts an actual PNG image node, with native history and project persistence. The tool retains editable source across document switches; the inserted image is a snapshot, not an external blob reference. Content changes invalidate old exports immediately. Closed targets fall back visibly to a new project.

DOCX export now supports embedded static PNG images with real media parts, image relationships and DrawingML sizing/alternative text. PNG structure/CRC and resource bounds are checked (8 MiB each, 32 images/16 MiB media total); images fit within page content bounds. Other image types, arbitrary placement and DOCX image import remain outside this export profile. Native saves retain supported editor image data.

Verification covers all QR modes, center mark/colors, Unicode, UTF-8 refusal, Code 128/EAN checksum refusal, actual PNG/SVG files and SVG raster decoding, real Docs insertion/undo/redo/native reopening, and independent python-docx/Pillow PNG embedding checks. Exact WPS visual parity, other barcode symbologies and broader Office image fidelity remain open. Nine tools remain planned.
