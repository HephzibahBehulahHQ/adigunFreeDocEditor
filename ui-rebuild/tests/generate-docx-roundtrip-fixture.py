"""Independent Word fixture with inline PNGs, formatting and one unsupported JPEG."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.section import WD_ORIENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
out=Path(__file__).parent/'fixtures'/'independent-png-roundtrip.docx'
image=Image.new('RGB',(3,2)); image.putdata([(255,0,0),(0,255,0),(0,0,255),(255,255,0),(255,0,255),(0,255,255)])
png=BytesIO();image.save(png,format='PNG');jpeg=BytesIO();image.save(jpeg,format='JPEG')
doc=Document();section=doc.sections[0];section.orientation=WD_ORIENT.LANDSCAPE;section.page_width=Inches(11);section.page_height=Inches(8.5)
for name in ['top_margin','bottom_margin','left_margin','right_margin']:setattr(section,name,Inches(1))
background=OxmlElement('w:background');background.set(qn('w:color'),'E6F0FF');doc._element.insert(0,background)
doc.add_heading('Independent image roundtrip',level=1)
p=doc.add_paragraph();r=p.add_run('Bold italic red');r.bold=True;r.italic=True;r.font.name='Arial';r.font.size=Pt(14);r.font.color.rgb=RGBColor(0xCC,0x11,0x22)
p=doc.add_paragraph('Before inline image ');pic=p.add_run().add_picture(BytesIO(png.getvalue()),width=Inches(.5));pic._inline.docPr.set('descr','Independent PNG & text');p.add_run(' after inline image')
doc.add_paragraph('Numbered entry',style='List Number');doc.add_paragraph('Bullet entry',style='List Bullet')
t=doc.add_table(rows=2,cols=2);t.cell(0,0).text='Header';t.cell(0,1).text='Value';t.cell(1,0).text='Cell PNG';t.cell(1,1).paragraphs[0].add_run().add_picture(BytesIO(png.getvalue()),width=Inches(.25))
p=doc.add_paragraph('Unsupported JPEG follows ');p.add_run().add_picture(BytesIO(jpeg.getvalue()),width=Inches(.5))
p=doc.add_paragraph('Bookmark target');start=OxmlElement('w:bookmarkStart');start.set(qn('w:id'),'17');start.set(qn('w:name'),'Target');end=OxmlElement('w:bookmarkEnd');end.set(qn('w:id'),'17');p._p.insert(0,start);p._p.insert(1,end)
p=doc.add_paragraph();link=OxmlElement('w:hyperlink');link.set(qn('w:anchor'),'Target');r=OxmlElement('w:r');text=OxmlElement('w:t');text.text='Go to target';r.append(text);link.append(r);p._p.append(link)
doc.save(out);print(out)
