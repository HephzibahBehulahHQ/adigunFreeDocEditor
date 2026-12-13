"""Independent reader for actual native/Word underline downloads."""
from pathlib import Path
from docx import Document
from docx.enum.text import WD_UNDERLINE
from docx.oxml.ns import qn
import json, base64
root = Path(__file__).resolve().parent
out = root.parent / 'work/docs-underline-settings'
source_file = root / 'fixtures/independent-underline.docx'
source = source_file.read_bytes()
original = Document(source_file)
assert original.paragraphs[0].runs[0].font.underline is True
assert original.paragraphs[3].runs[0].font.underline == WD_UNDERLINE.DOUBLE
assert original.paragraphs[3].runs[0]._r.rPr.find(qn('w:u')).get(qn('w:color')) == 'FF0000'
assert (out / 'original.docx').read_bytes() == source
native = json.loads((out / 'browser-underline.adigun.json').read_text())
assert base64.b64decode(native['document']['docxSource']['data']) == source
assert 'Special underline styles were converted to single underline' in json.dumps(native['document'])
doc = Document(out / 'browser-underline.docx')
assert [p.text for p in doc.paragraphs] == ['Underline', 'Plain', 'Link', 'Legacy double', 'Unchanged']
assert doc.paragraphs[0].runs[0].font.underline is True
assert doc.paragraphs[1].runs[0].font.underline is None
assert doc.paragraphs[0].runs[0].font.strike is True
assert doc.paragraphs[1].runs[0].font.strike is True
assert doc.paragraphs[0].runs[0].bold is True
assert doc.paragraphs[1].runs[0].italic is True
for p in doc.paragraphs[:2]: assert p.runs[0].font.name == 'Georgia'
link = doc.paragraphs[2].hyperlinks[0]
assert link.address == 'https://example.test'
assert link.runs[0].font.name == 'Georgia'
assert link.runs[0].font.underline is None
# The legacy source's pre-existing warned conversion is not claimed as Double/color support.
assert doc.paragraphs[3].runs[0].font.underline is True
assert doc.paragraphs[3].runs[0]._r.rPr.find(qn('w:u')).get(qn('w:color')) is None
print('PASS independent actual underline/native/source reader')
