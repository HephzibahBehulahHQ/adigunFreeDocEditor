"""Author the indentation input independently of the application exporter."""
from pathlib import Path
from docx import Document
from docx.shared import Twips
p = Path(__file__).with_name('independent-left-indent.docx')
doc = Document()
first = doc.add_paragraph()
first.paragraph_format.left_indent = Twips(567)
first.add_run('Imported ').bold = True
first.add_run('paragraph').italic = True
heading = doc.add_heading('Heading', 2)
heading.paragraph_format.left_indent = Twips(0)
table = doc.add_table(rows=1, cols=1)
cell = table.cell(0, 0).paragraphs[0]
cell.add_run('Cell paragraph').underline = True
cell.paragraph_format.left_indent = Twips(567)
doc.add_paragraph('Unchanged')
doc.save(p)
assert Document(p).paragraphs[0].paragraph_format.left_indent.twips == 567
