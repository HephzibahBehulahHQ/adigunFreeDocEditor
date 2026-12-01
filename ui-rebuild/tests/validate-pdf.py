"""Independent PDF page content, ordering, native persistence and reader round trip."""
from pathlib import Path
from io import BytesIO
import base64
import json
from pypdf import PdfReader, PdfWriter
work = Path(__file__).resolve().parents[1] / 'work'
source = PdfReader(work / 'pdf' / 'source.pdf', strict=True)
assert len(source.pages) == 3
texts = [page.extract_text() for page in source.pages]
assert 'Project overview' in texts[0] and 'Installation checklist' in texts[2]
assert [page.extract_text() for page in PdfReader(work / 'pdf' / 'extracted.pdf', strict=True).pages] == [texts[2], texts[0]]
merged = PdfReader(work / 'pdf' / 'merged.pdf', strict=True)
assert [page.extract_text() for page in merged.pages] == [texts[0], texts[1], texts[2], texts[0]]
writer = PdfWriter()
for page in merged.pages:
    writer.add_page(page)
reopened = BytesIO()
writer.write(reopened)
reopened.seek(0)
assert len(PdfReader(reopened, strict=True).pages) == 4
native = json.loads((work / 'browser' / 'pdf-browser-native.adigun.json').read_text())
raw = (work / 'browser' / 'pdf-browser-original.pdf').read_bytes()
assert base64.b64decode(native['document']['pdfSource']['data'], validate=True) == raw
assert len(PdfReader(BytesIO(raw), strict=True).pages) == 3
assert len(PdfReader(work / 'browser' / 'pdf-browser-blank.pdf', strict=True).pages) == 1
print('PASS: independent pypdf validates actual page text/order, merged save/reopen and native/browser PDF byte equality.')
