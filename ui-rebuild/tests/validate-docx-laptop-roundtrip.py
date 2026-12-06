"""Independent Python OOXML, python-docx and Pillow verification of browser download."""
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
from xml.etree import ElementTree as ET
from PIL import Image
from docx import Document
path=Path(__file__).parent.parent/'work'/'browser'/'docs-laptop-roundtrip.docx'
with ZipFile(path) as archive:
 assert archive.testzip() is None
 for name in archive.namelist():
  if name.endswith(('.xml','.rels')):ET.fromstring(archive.read(name))
 pictures=[name for name in archive.namelist() if name.startswith('word/media/') and name.endswith('.png')]
 assert len(pictures)==2
 for name in pictures:
  image=Image.open(BytesIO(archive.read(name))).convert('RGB');assert image.size==(3,2);assert list(image.getdata())==[(255,0,0),(0,255,0),(0,0,255),(255,255,0),(255,0,255),(0,255,255)]
 xml=ET.fromstring(archive.read('word/document.xml'));ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
 assert len(xml.findall('.//w:drawing',ns))==2
 assert any(node.get('{'+ns['w']+'}name')=='Target' for node in xml.findall('.//w:bookmarkStart',ns))
 assert any(node.get('{'+ns['w']+'}anchor')=='Target' for node in xml.findall('.//w:hyperlink',ns))
 assert xml.find('w:background',ns).get('{'+ns['w']+'}color')=='E6F0FF'
document=Document(path);text=' '.join(p.text for p in document.paragraphs);assert 'Independent image roundtrip' in text;assert 'Typed after import' in text
assert any(run.bold and run.italic and 'Bold italic red' in run.text for p in document.paragraphs for run in p.runs)
assert len(document.tables)==1;assert len(document.tables[0].rows)==2;assert len(document.inline_shapes)==2
assert round(document.sections[0].page_width/914400,2)==11;assert round(document.sections[0].page_height/914400,2)==8.5
print('Independent DOCX reader: text/marks/table/2 exact PNGs/bookmark/reference/page geometry passed')
