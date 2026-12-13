"""Independent python-docx reader for generated Font Apply artifacts."""
from pathlib import Path
from docx import Document
root = Path(__file__).resolve().parent.parent / 'work' / 'docs-font-settings'
paths = [root / 'font-settings.docx', root / 'browser-font.docx']
for path in paths:
    document = Document(path)
    runs = [run for paragraph in document.paragraphs for run in paragraph.runs if run.text.strip()]
    target = next(run for run in runs if run.text in ('Roundtrip', 'Alpha'))
    assert target.font.name == ('Arial' if target.text == 'Roundtrip' else 'Georgia')
    assert target.font.size.pt == 24
    assert str(target.font.color.rgb) == '1267AB'
    assert target.bold
    if target.text == 'Alpha':
        assert document.paragraphs[1].text == 'Unchanged'
        assert next(run for run in runs if run.text == 'Beta').italic
    print('PASS independent python-docx:', path)
