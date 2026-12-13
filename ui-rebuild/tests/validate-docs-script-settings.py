"""Read actual browser-downloaded script formatting using python-docx."""
from pathlib import Path
from docx import Document
import json, base64
root = Path(__file__).resolve().parent
out = root.parent / 'work/docs-script-settings'
source_file = root / 'fixtures/independent-scripts.docx'
source = source_file.read_bytes()
original = Document(source_file)
assert original.paragraphs[0].runs[0].font.superscript is True
assert original.paragraphs[1].runs[0].font.subscript is True
assert original.paragraphs[2].runs[0].font.superscript is None
assert (out / 'original.docx').read_bytes() == source
native = json.loads((out / 'browser-scripts.adigun.json').read_text())
assert base64.b64decode(native['document']['docxSource']['data']) == source
doc = Document(out / 'browser-scripts.docx')
assert [p.text for p in doc.paragraphs] == ['Super', 'Sub', 'Baseline', 'Unchanged']
for index, paragraph in enumerate(doc.paragraphs):
    for run in paragraph.runs:
        if not run.text: continue
        assert (run.font.superscript is True) == (index == 0)
        assert (run.font.subscript is True) == (index == 1)
        if index < 3: assert run.font.name == 'Georgia'
assert any(run.bold for run in doc.paragraphs[0].runs)
assert any(run.italic for run in doc.paragraphs[1].runs)
assert any(run.underline for run in doc.paragraphs[2].runs)
legacy = json.loads((out / 'browser-legacy-scripts.adigun.json').read_text())
assert '<sub><sup>Legacy</sup></sub>' in legacy['document']['html']
assert base64.b64decode(legacy['document']['docxSource']['data']) == source
resolved = Document(out / 'browser-resolved-scripts.docx')
assert [p.text for p in resolved.paragraphs] == ['Legacy']
assert resolved.paragraphs[0].runs[0].font.superscript is True
assert resolved.paragraphs[0].runs[0].font.subscript is not True
print('PASS independent actual script/native/source reader')
