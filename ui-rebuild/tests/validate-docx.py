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

import_source = source.with_name('docx-import-roundtrip.docx')
import_document = Document(import_source)
assert import_document.paragraphs[0].text == 'Independent DOCX import fixture'
assert import_document.paragraphs[0].style.name == 'Heading 1'
assert any('Straße & café.' in p.text for p in import_document.paragraphs)
assert import_document.paragraphs[-1].text == 'Edited in Adigun'
assert [[c.text for c in r.cells] for r in import_document.tables[0].rows] == [['Name', 'Value'], ['Independent cell', '42']]
import_document.save(source.with_name('docx-import-reader-roundtrip.docx'))
assert Document(source.with_name('docx-import-reader-roundtrip.docx')).paragraphs[-1].text == 'Edited in Adigun'
print('PASS: independently authored DOCX → editable import → edit → native persistence → DOCX export → independent reader/save/reopen')

layout_document = Document(source.with_name('docx-layout-validation.docx'))
section = layout_document.sections[0]
assert section.page_width.twips == 15840 and section.page_height.twips == 12240
assert section.orientation == 1
assert all(getattr(section, side + '_margin').twips == 720 for side in ['top', 'right', 'bottom', 'left'])
layout_document.save(source.with_name('docx-layout-reader-roundtrip.docx'))
assert Document(source.with_name('docx-layout-reader-roundtrip.docx')).sections[0].page_width.twips == 15840
print('PASS: independent reader preserves Letter landscape size and narrow margins')
symbol_document = Document(source.with_name('docx-symbol-validation.docx'))
assert symbol_document.paragraphs[0].text == 'Start before𝛂'
symbol_document.save(source.with_name('docx-symbol-reader-roundtrip.docx'))
assert Document(source.with_name('docx-symbol-reader-roundtrip.docx')).paragraphs[0].text == 'Start before𝛂'
print('PASS: independent reader preserves inserted astral Unicode symbol')
