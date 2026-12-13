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

# Separate independently authored whitespace fixture. Never strip/normalize the
# expected or downloaded text; tabs, line breaks and edge spaces are significant.
import base64
import json
from html.parser import HTMLParser
whitespace_root = Path(__file__).resolve().parent.parent
whitespace_fixture = whitespace_root / 'tests' / 'fixtures' / 'independent-whitespace.docx'
whitespace_outputs = whitespace_root / 'work' / 'browser'
whitespace_texts = ['  Leading  Bold   middle  trailing  ', ' \tFirst\t\tSecond\t ', '  First line\n Second  line \n\tThird line  ', 'Alpha', '', ' Beta  ']
whitespace_sequence = [{'type': 'paragraph', 'text': text} if index != 4 else {'type': 'pageBreak'} for index, text in enumerate(whitespace_texts)]
for whitespace_path in (whitespace_fixture, whitespace_outputs / 'docs-whitespace-roundtrip.docx'):
 whitespace_document = Document(whitespace_path)
 assert [paragraph.text for paragraph in whitespace_document.paragraphs] == whitespace_texts, whitespace_path
 assert any(run.text == 'Bold   middle' and run.bold is True for run in whitespace_document.paragraphs[0].runs)
 with ZipFile(whitespace_path) as whitespace_archive:
  assert whitespace_archive.testzip() is None
  for whitespace_part in whitespace_archive.namelist():
   if whitespace_part.endswith(('.xml', '.rels')): ET.fromstring(whitespace_archive.read(whitespace_part))
  whitespace_xml = ET.fromstring(whitespace_archive.read('word/document.xml'))
  assert len(whitespace_xml.findall('.//w:tab', ns)) == 5
  whitespace_breaks = whitespace_xml.findall('.//w:br', ns)
  assert sum(node.get('{'+ns['w']+'}type') == 'page' for node in whitespace_breaks) == 1
  assert sum(node.get('{'+ns['w']+'}type') in (None, 'textWrapping') for node in whitespace_breaks) == 2
  for whitespace_text_node in whitespace_xml.findall('.//w:t', ns):
   text_value = whitespace_text_node.text or ''
   if text_value.startswith(' ') or text_value.endswith(' '): assert whitespace_text_node.get('{http://www.w3.org/XML/1998/namespace}space') == 'preserve'

class WhitespaceNativeReader(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True)
  self.blocks = []
  self.paragraph = None
 def handle_starttag(self, tag, attrs):
  if tag == 'p': self.paragraph = ''
  elif tag == 'br' and self.paragraph is not None: self.paragraph += '\n'
  elif tag == 'div' and dict(attrs).get('data-page-break') == 'true': self.blocks.append({'type': 'pageBreak'})
 def handle_data(self, data):
  if self.paragraph is not None: self.paragraph += data
 def handle_endtag(self, tag):
  if tag == 'p':
   assert self.paragraph is not None
   self.blocks.append({'type': 'paragraph', 'text': self.paragraph})
   self.paragraph = None

for whitespace_native_name, whitespace_original in [('docs-whitespace-roundtrip.adigun.json', whitespace_fixture.read_bytes()), ('docs-whitespace-word-reopened.adigun.json', (whitespace_outputs / 'docs-whitespace-roundtrip.docx').read_bytes())]:
 whitespace_native = json.loads((whitespace_outputs / whitespace_native_name).read_text())['document']
 whitespace_parser = WhitespaceNativeReader()
 whitespace_parser.feed(whitespace_native['html'])
 assert whitespace_parser.blocks == whitespace_sequence, whitespace_native_name
 assert base64.b64decode(whitespace_native['docxSource']['data'], validate=True) == whitespace_original
 assert whitespace_native['docxSource']['byteLength'] == len(whitespace_original)
assert (whitespace_outputs / 'docs-whitespace-original.docx').read_bytes() == whitespace_fixture.read_bytes()
print('Independent whitespace DOCX/native reader: exact spaces/tabs/line breaks/page marker/bold/original bytes passed')
