"""Independent validation of actual downloaded indentation files."""
from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
import json, base64
root = Path(__file__).resolve().parent
out = root.parent / 'work/docs-left-indent'
source_file = root / 'fixtures/independent-left-indent.docx'
source = source_file.read_bytes()
source_doc = Document(source_file)
assert source_doc.paragraphs[0].paragraph_format.left_indent.twips == 567
assert source_doc.tables[0].cell(0, 0).paragraphs[0].paragraph_format.left_indent.twips == 567
assert (out / 'original.docx').read_bytes() == source
native = json.loads((out / 'browser-indent.adigun.json').read_text())
assert base64.b64decode(native['document']['docxSource']['data']) == source
doc = Document(out / 'browser-indent.docx')
assert [p.text for p in doc.paragraphs] == ['Imported paragraph', 'Heading', 'Unchanged']
for paragraph in doc.paragraphs[:2]:
    assert paragraph.paragraph_format.left_indent.twips == 709
    assert paragraph.paragraph_format.alignment == WD_ALIGN_PARAGRAPH.CENTER
assert doc.tables[0].cell(0, 0).paragraphs[0].paragraph_format.left_indent.twips == 709
assert doc.tables[0].cell(0, 0).text == 'Cell paragraph'
assert doc.paragraphs[-1].paragraph_format.left_indent is None
assert any(run.bold for run in doc.paragraphs[0].runs)
assert any(run.italic for run in doc.paragraphs[0].runs)
assert any(run.underline for run in doc.tables[0].cell(0, 0).paragraphs[0].runs)

assert Document(out / 'browser-high-indent.docx').paragraphs[0].paragraph_format.left_indent.twips == 6236

from html.parser import HTMLParser
class Paragraphs(HTMLParser):
    def __init__(self):
        super().__init__(); self.paragraphs = []
    def handle_starttag(self, tag, attrs):
        if tag == 'p': self.paragraphs.append(dict(attrs))
high = json.loads((out / 'browser-high-indent.adigun.json').read_text())
parser = Paragraphs(); parser.feed(high['document']['html'])
assert float(parser.paragraphs[0]['data-docs-indent']) == 6236 / 15
assert base64.b64decode(high['document']['docxSource']['data']) == source

print('PASS independent actual native/Word/source indentation reader (709 twips)')
