"""Independent native/DOCX picture reader; not a Word/WPS renderer or animation test."""
from base64 import b64decode
from collections import Counter
from hashlib import sha256
from html.parser import HTMLParser
from io import BytesIO
import json
from pathlib import Path, PurePosixPath
import posixpath
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import docx
from docx import Document
from docx.enum.shape import WD_INLINE_SHAPE
from PIL import Image, __version__ as pillow_version

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent.parent / 'work' / 'browser'
EXPECTED = [('proof.png', (32, 20)), ('proof.jpg', (32, 20)), ('proof.gif', (1, 1)), ('proof.webp', (32, 20))]
NS = {
    'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
    'wp': 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',
    'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
    'pic': 'http://schemas.openxmlformats.org/drawingml/2006/picture',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    'pr': 'http://schemas.openxmlformats.org/package/2006/relationships',
    'ct': 'http://schemas.openxmlformats.org/package/2006/content-types',
}

class NativeHtml(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.images = []
        self.text = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == 'img':
            self.images.append(dict(attrs))

    def handle_data(self, data):
        self.text.append(data)


def decoded_png(data, expected_size):
    assert data.startswith(b'\x89PNG\r\n\x1a\n'), 'Actual PNG signature required'
    assert 0 < len(data) <= 8 * 1024 * 1024, 'PNG media must remain within 8 MiB'
    with Image.open(BytesIO(data)) as image:
        assert image.format == 'PNG', 'Pillow must identify actual PNG bytes'
        assert image.size == expected_size, (image.size, expected_size)
        assert 0 < image.width * image.height <= 16_000_000
        assert getattr(image, 'n_frames', 1) == 1, 'Exported PNG must be static'
        image.verify()
    # verify() checks the file; a separate open/load proves actual pixel decoding.
    with Image.open(BytesIO(data)) as image:
        image.load()
        assert image.size == expected_size
        assert len(image.convert('RGBA').tobytes()) == expected_size[0] * expected_size[1] * 4
    return sha256(data).hexdigest()


native = json.loads((ROOT / 'docs-pictures.adigun.json').read_text(encoding='utf-8'))
assert native['format'] == 'adigun-native-preview' and native['version'] == 1
assert native['document']['kind'] == 'docs'
assert native['document']['name'] == 'Picture insertion test.docx'
html = NativeHtml()
html.feed(native['document']['html'])
html.close()
assert len(html.images) == 4
native_bytes = []
for image, (name, dimensions) in zip(html.images, EXPECTED, strict=True):
    assert image.get('alt') == name, 'Original filename must survive as alt text'
    prefix = 'data:image/png;base64,'
    assert image.get('src', '').startswith(prefix), 'Native pictures must embed PNG, not external links'
    data = b64decode(image['src'][len(prefix):], validate=True)
    decoded_png(data, dimensions)
    native_bytes.append(data)
for text in ['Picture insertion start.', 'Typing after picture']:
    assert text in ''.join(html.text), 'Native surrounding text must remain intact'

source = ROOT / 'docs-pictures.docx'
reader = Document(source)
assert len(reader.inline_shapes) == 4, 'python-docx must expose four individual editable inline pictures'
for shape, (_, dimensions) in zip(reader.inline_shapes, EXPECTED, strict=True):
    assert shape.type == WD_INLINE_SHAPE.PICTURE
    assert shape.width == dimensions[0] * 9525 and shape.height == dimensions[1] * 9525
for text in ['Picture insertion start.', 'Typing after picture']:
    assert text in '\n'.join(paragraph.text for paragraph in reader.paragraphs), 'DOCX surrounding text must remain intact'

entries = []
with ZipFile(source) as archive:
    assert archive.testzip() is None, 'DOCX ZIP CRC integrity'
    assert len(archive.namelist()) == len(set(archive.namelist())), 'Duplicate ZIP entries are invalid'
    for name in archive.namelist():
        if name.endswith(('.xml', '.rels')):
            ET.fromstring(archive.read(name))
    xml = ET.fromstring(archive.read('word/document.xml'))
    relationships = ET.fromstring(archive.read('word/_rels/document.xml.rels'))
    rels = {}
    for rel in relationships.findall('pr:Relationship', NS):
        assert rel.attrib['Id'] not in rels, 'Duplicate relationship ID'
        rels[rel.attrib['Id']] = rel.attrib
    types = ET.fromstring(archive.read('[Content_Types].xml'))
    defaults = {item.attrib['Extension']: item.attrib['ContentType'] for item in types.findall('ct:Default', NS)}
    overrides = {item.attrib['PartName'].lstrip('/'): item.attrib['ContentType'] for item in types.findall('ct:Override', NS)}
    drawings = xml.findall('.//w:drawing', NS)
    assert len(drawings) == 4 and len(xml.findall('.//wp:inline', NS)) == 4
    assert not xml.findall('.//wp:anchor', NS), 'Pictures must be individual inline drawings, not flattened pages'
    ids = set()
    referenced = []
    for index, (drawing, (name, dimensions), data) in enumerate(zip(drawings, EXPECTED, native_bytes, strict=True), start=1):
        inline = drawing.find('wp:inline', NS)
        assert inline is not None
        props = inline.find('wp:docPr', NS)
        assert props is not None and props.attrib.get('descr') == name
        assert props.attrib['id'] not in ids, 'Drawing IDs must be unique'
        ids.add(props.attrib['id'])
        extents = [inline.find('wp:extent', NS), inline.find('.//pic:spPr/a:xfrm/a:ext', NS)]
        for extent in extents:
            assert extent is not None
            assert (int(extent.attrib['cx']), int(extent.attrib['cy'])) == (dimensions[0] * 9525, dimensions[1] * 9525)
        blips = inline.findall('.//a:blip', NS)
        assert len(blips) == 1 and '{' + NS['r'] + '}link' not in blips[0].attrib
        rel_id = blips[0].attrib['{' + NS['r'] + '}embed']
        assert rel_id in rels
        rel = rels[rel_id]
        assert rel['Type'] == NS['r'] + '/image' and rel.get('TargetMode', 'Internal') == 'Internal'
        assert not rel['Target'].startswith(('/', '\\')) and '\\' not in rel['Target']
        part = posixpath.normpath(posixpath.join('word', rel['Target']))
        assert part.startswith('word/media/') and '..' not in PurePosixPath(part).parts
        assert part in archive.namelist() and part.endswith('.png')
        assert overrides.get(part, defaults.get('png')) == 'image/png'
        media = archive.read(part)
        assert media == data, 'Native embedded PNG must exactly match its corresponding DrawingML media bytes'
        digest = decoded_png(media, dimensions)
        # python-docx's independent relationship graph must resolve the same actual image.
        assert reader.part.related_parts[rel_id].blob == data
        referenced.append(part)
        entries.append({'index': index, 'alt': name, 'pixels': list(dimensions), 'part': part, 'sha256': digest, 'bytes': len(media)})
    media_parts = [name for name in archive.namelist() if name.startswith('word/media/') and not name.endswith('/')]
    assert set(media_parts) == set(referenced), 'No unrelated or dangling DOCX image media'
    fixture_paths = sorted(ROOT.glob('docs-pictures-image-*.png'))
    assert len(fixture_paths) == len(media_parts), 'Browser must extract each actual exported PNG media fixture'
    assert Counter(path.read_bytes() for path in fixture_paths) == Counter(archive.read(part) for part in media_parts)

report = {
    'readers': {'python-docx': docx.__version__, 'Pillow': pillow_version},
    'nativePictures': 4, 'individualInlineDrawingMLPictures': 4,
    'zipCrcAndXml': 'valid', 'imageRelationships': 'internal and resolved',
    'nativeToDocxPngBytes': 'exact for every picture',
    'altAndDimensions': 'preserved', 'surroundingText': 'preserved',
    'pillowActualPngDecode': True, 'pictures': entries,
    'scope': 'Independent native/DOCX package and PNG pixel readers. Four separately represented inline pictures; not Word/WPS visual rendering or a full image-editor claim. Original JPEG/GIF/WebP animation, metadata and source encodings are not preserved or promised; converted media are static PNG frames.',
}
(ROOT / 'docs-pictures-reader-report.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps(report))
