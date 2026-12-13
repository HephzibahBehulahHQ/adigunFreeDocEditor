"""Create underline input using Word's independent OOXML representation."""
from pathlib import Path
from docx import Document
from docx.enum.text import WD_UNDERLINE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
path = Path(__file__).with_name('independent-underline.docx')
doc = Document()
r = doc.add_paragraph().add_run('Underline'); r.underline = True; r.bold = True
r = doc.add_paragraph().add_run('Plain'); r.italic = True
p = doc.add_paragraph(); link = OxmlElement('w:hyperlink'); link.set(qn('r:id'), p.part.relate_to('https://example.test', RT.HYPERLINK, is_external=True)); run = OxmlElement('w:r'); text = OxmlElement('w:t'); text.text = 'Link'; run.append(text); link.append(run); p._p.append(link)
r = doc.add_paragraph().add_run('Legacy double'); r.font.underline = WD_UNDERLINE.DOUBLE
r._r.get_or_add_rPr().find(qn('w:u')).set(qn('w:color'), 'FF0000')
doc.add_paragraph('Unchanged')
doc.save(path)
