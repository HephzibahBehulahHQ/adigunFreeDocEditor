"""Independently read actual browser-downloaded native/DOCX direct strike output."""
from pathlib import Path
from docx import Document
import json
out = Path(__file__).resolve().parent.parent / 'work/docs-font-strike'
native = json.loads((out / 'browser-strike.adigun.json').read_text())
assert native['document']['docxSource']['data']
doc = Document(out / 'browser-strike.docx')
assert [p.text for p in doc.paragraphs] == ['Alpha Beta', 'Unchanged', 'Clear this strike']
for index, paragraph in enumerate(doc.paragraphs):
    for run in paragraph.runs:
        if run.text:
            assert (run.font.strike is True) == (index == 0), (index, run.text, run.font.strike)
for run in doc.paragraphs[0].runs:
    if run.text:
        assert run.font.name == 'Georgia'
        assert run.font.size.pt == 14
        assert str(run.font.color.rgb) == '123456'
assert any(run.bold is True for run in doc.paragraphs[0].runs if run.text)
assert any(run.italic is True for run in doc.paragraphs[0].runs if run.text)
assert any(run.underline is True for run in doc.paragraphs[0].runs if run.text)
source = Path(__file__).resolve().parent / 'fixtures/independent-basic.docx'
assert (out / 'original.docx').read_bytes() == source.read_bytes()
import base64
assert base64.b64decode(native['document']['docxSource']['data']) == source.read_bytes()
print('PASS independent direct single-strike Word/native/source reader')
