"""Read actual DOCX break outputs independently of the application parser."""
from pathlib import Path
from docx import Document
root = Path(__file__).resolve().parents[1] / 'work' / 'docs-breaks'
namespace = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
expected = [('breaks.docx', 1, 1)] + [(f'browser-{section}-{kind}.docx', int(kind == 'page'), int(kind == 'line')) for section in ('insert', 'layout') for kind in ('page', 'line')]
for name, pages, lines in expected:
    document = Document(root / name)
    element = document.element
    breaks = element.xpath('.//w:br')
    assert sum(node.get('{'+namespace['w']+'}type') == 'page' for node in breaks) == pages, name
    assert sum(node.get('{'+namespace['w']+'}type') in (None, 'textWrapping') for node in breaks) == lines, name
    text = ''.join(node.text or '' for node in element.xpath('.//w:t'))
    assert text == 'Alpha BetaUnchanged' + ('After page break' if name == 'breaks.docx' else ''), (name, text)
    runs = [run for paragraph in document.paragraphs for run in paragraph.runs if run.text.strip() and run.text != 'Unchanged' and 'After page break' not in run.text]
    assert runs
    assert all(run.bold is True and run.font.name == 'Arial' and run.font.size.pt == 18 and str(run.font.color.rgb) == '123456' for run in runs), name
    print('PASS independent python-docx:', root / name)
