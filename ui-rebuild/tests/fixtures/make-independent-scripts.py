"""Independently author direct Word vertical alignment input."""
from pathlib import Path
from docx import Document
path = Path(__file__).with_name('independent-scripts.docx')
doc = Document()
r = doc.add_paragraph().add_run('Super'); r.font.superscript = True; r.bold = True
r = doc.add_paragraph().add_run('Sub'); r.font.subscript = True; r.italic = True
r = doc.add_paragraph().add_run('Baseline'); r.underline = True
doc.add_paragraph('Unchanged')
doc.save(path)
