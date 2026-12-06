"""Independent fixture authored with python-pptx, never our exporter."""
from pathlib import Path
from io import BytesIO
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor
from PIL import Image
out=Path(__file__).parent/'fixtures'/'independent-import.pptx'
p=Presentation();p.slide_width=Inches(10);p.slide_height=Inches(7.5)
s=p.slides.add_slide(p.slide_layouts[6]);s.background.fill.solid();s.background.fill.fore_color.rgb=RGBColor.from_string('E8F0FA')
a=s.shapes.add_textbox(Inches(1),Inches(.5),Inches(7),Inches(1));a.text_frame.clear();r=a.text_frame.paragraphs[0].add_run();r.text='Independent deck — 世界';r.font.size=Pt(28);r.font.bold=True;r.font.name='Arial';r.font.color.rgb=RGBColor.from_string('123456')
b=s.shapes.add_textbox(Inches(2),Inches(2),Inches(4),Inches(2));b.rotation=15;b.text_frame.clear();q=b.text_frame.paragraphs[0];q.alignment=PP_ALIGN.CENTER;r=q.add_run();r.text='Editable body';r.font.italic=True;r.font.size=Pt(20);r.font.color.rgb=RGBColor.from_string('884422');q=b.text_frame.add_paragraph();q.text='Second paragraph'
sh=s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,Inches(.3),Inches(4),Inches(2),Inches(1));sh.fill.solid();sh.fill.fore_color.rgb=RGBColor.from_string('4472C4');sh.line.color.rgb=RGBColor.from_string('FF0000');sh.line.width=Pt(2)
img=Image.new('RGB',(16,12),(30,160,80));data=BytesIO();img.save(data,format='PNG');data.seek(0);pic=s.shapes.add_picture(data,Inches(6),Inches(4),width=Inches(2),height=Inches(1.5));pic.crop_left=.1;pic.crop_right=.2
s.notes_slide.notes_text_frame.text='Independent speaker notes\nSecond notes line'
s2=p.slides.add_slide(p.slide_layouts[1]);s2.shapes.title.text='Second in document order';s2.placeholders[1].text='Inherited geometry and theme';s2.notes_slide.notes_text_frame.text='Second slide notes'
p.save(out)
print(out)
