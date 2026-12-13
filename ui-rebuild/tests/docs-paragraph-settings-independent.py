"""Independent python-docx validation of actual Paragraph Apply exports."""
from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
root = Path(__file__).resolve().parent.parent / 'work' / 'docs-paragraph-settings'
for name in ('paragraph-settings.docx', 'browser-paragraph.docx'):
    path = root / name
    document = Document(path)
    paragraph = document.paragraphs[0]
    assert paragraph.alignment == WD_ALIGN_PARAGRAPH.JUSTIFY
    assert paragraph.paragraph_format.line_spacing == 1.75
    assert paragraph.paragraph_format.line_spacing_rule == WD_LINE_SPACING.MULTIPLE
    assert paragraph.paragraph_format.space_before.pt == 6
    assert paragraph.paragraph_format.space_after.pt == 8
    assert next(run for run in paragraph.runs if run.text in ('Roundtrip', 'Alpha')).bold
    assert document.paragraphs[-1].text == 'Unchanged'
    if name.startswith('browser'):
        assert document.paragraphs[1].text == 'Heading'
        assert document.paragraphs[1].alignment == WD_ALIGN_PARAGRAPH.JUSTIFY
        assert document.paragraphs[1].paragraph_format.line_spacing == 1.75
        assert next(run for run in paragraph.runs if run.text == 'Alpha').font.name == 'Arial'
        assert next(run for run in paragraph.runs if run.text == 'Beta').italic
    print('PASS independent python-docx:', path)
