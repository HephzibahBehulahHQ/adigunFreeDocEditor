"""Independent package/content validation. This is not a Word/WPS renderer."""
from pathlib import Path
import json
from zipfile import ZipFile
from xml.etree import ElementTree
import docx
from docx import Document
source = Path(__file__).parent.parent / 'work' / 'docx-validation.docx'
with ZipFile(source) as archive:
    assert archive.testzip() is None
    for name in archive.namelist():
        if name.endswith(('.xml', '.rels')):
            ElementTree.fromstring(archive.read(name))
document = Document(source)
assert [p.text for p in document.paragraphs] == ['Export validation', 'Bold and plain', 'List item']
assert document.paragraphs[0].style.name == 'Heading 1'
assert document.paragraphs[1].runs[0].bold is True
assert document.styles['Normal'].base_style is None
assert len(document.tables) == 1
assert [[cell.text for cell in row.cells] for row in document.tables[0].rows] == [['Header'], ['Cell value']]
roundtrip = source.with_name('docx-validation-reader-roundtrip.docx')
document.save(roundtrip)
reopened = Document(roundtrip)
assert [p.text for p in reopened.paragraphs] == [p.text for p in document.paragraphs]
assert reopened.tables[0].cell(1, 0).text == 'Cell value'
print(json.dumps({'reader': 'python-docx', 'version': docx.__version__, 'zipCRC': 'valid', 'xml': 'well-formed', 'paragraphs': 3, 'tables': 1, 'readerRoundTrip': True, 'scope': 'independent package/content reader; not Word/WPS rendering'}))
