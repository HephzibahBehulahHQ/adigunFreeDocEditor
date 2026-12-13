"""Author a whitespace fixture with python-docx, independently of the application.

Run with the pinned independent-reader environment; the browser uses the committed
binary. Literal spaces/tabs and line/page break elements are intentional.
"""
from pathlib import Path
from docx import Document
from docx.enum.text import WD_BREAK

document = Document()
document.core_properties.title = 'Independent significant whitespace fixture'
document.core_properties.author = 'Independent acceptance fixture'
paragraph = document.add_paragraph()
paragraph.add_run('  Leading  ')
paragraph.add_run('Bold   middle').bold = True
paragraph.add_run('  trailing  ')
document.add_paragraph(' \tFirst\t\tSecond\t ')
paragraph = document.add_paragraph()
paragraph.add_run('  First line').add_break()
paragraph.add_run(' Second  line ').add_break()
paragraph.add_run('\tThird line  ')
document.add_paragraph('Alpha')
document.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
document.add_paragraph(' Beta  ')
document.save(Path(__file__).with_name('independent-whitespace.docx'))
