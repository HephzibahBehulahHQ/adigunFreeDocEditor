"""Regenerate the independent DOCX fixture with the pinned Python writer."""
from pathlib import Path
from docx import Document
source = Path(__file__).parent / 'fixtures' / 'independent-basic.docx'
source.parent.mkdir(parents=True, exist_ok=True)
doc = Document()
doc.core_properties.author = 'AdigunFreeDocEditor test suite'
doc.core_properties.title = 'Independent Python-writer import fixture'
doc.add_heading('Independent DOCX import fixture', 1)
paragraph = doc.add_paragraph('Straße & café. ')
paragraph.add_run('Bold from another writer').bold = True
doc.add_paragraph('Ordered item', style='List Number')
table = doc.add_table(rows=2, cols=2)
table.cell(0, 0).text = 'Name'
table.cell(0, 1).text = 'Value'
table.cell(1, 0).text = 'Independent cell'
table.cell(1, 1).text = '42'
doc.save(source)
print(source)
