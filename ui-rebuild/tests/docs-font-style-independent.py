"""Independently inspect direct positive/negative emphasis in heading DOCX runs."""
from pathlib import Path
from docx import Document
root = Path(__file__).resolve().parents[1] / 'work' / 'docs-font-style'
expected = [('Regular', False, False), ('Bold', True, False), ('Italic', False, True), ('Bold Italic', True, True)]
for name in ('font-styles.docx', 'browser-font-styles.docx'):
    document = Document(root / name)
    for index, (text, bold, italic) in enumerate(expected):
        paragraph = document.paragraphs[index]
        assert paragraph.text == text
        assert paragraph.style.name == 'Heading 2'
        run = next(run for run in paragraph.runs if run.text)
        assert run.bold is bold, (text, run.bold)
        assert run.italic is italic, (text, run.italic)
        assert paragraph.style.font.bold is True
        if name.startswith('browser'):
            assert run.font.name == 'Arial'
            assert run.font.size.pt == 18
            assert str(run.font.color.rgb) == '123456'
    if name.startswith('browser'):
        assert document.paragraphs[-1].text == 'Unchanged'
    print('PASS independent python-docx:', root / name)
