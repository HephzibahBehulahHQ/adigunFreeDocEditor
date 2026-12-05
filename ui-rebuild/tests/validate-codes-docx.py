"""Independent Office reader checks for actual generated-code image export."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from PIL import Image
from docx import Document
work = Path(__file__).resolve().parents[1] / 'work' / 'browser'
with ZipFile(work / 'codes-inserted.docx') as archive:
    assert archive.testzip() is None
    media = [name for name in archive.namelist() if name.startswith('word/media/')]
    assert len(media) == 1 and media[0].endswith('.png')
    with Image.open(BytesIO(archive.read(media[0]))) as embedded, Image.open(work / 'codes-url.png') as downloaded:
        embedded.load()
        downloaded.load()
        assert embedded.size == downloaded.size == (1024, 1024)
        assert embedded.convert('RGBA').tobytes() == downloaded.convert('RGBA').tobytes()
doc = Document(work / 'codes-inserted.docx')
assert len(doc.inline_shapes) == 1
assert doc.inline_shapes[0].width > 0 and doc.inline_shapes[0].height > 0
doc.save(work / 'codes-reader-roundtrip.docx')
assert len(Document(work / 'codes-reader-roundtrip.docx').inline_shapes) == 1
print('PASS: independent python-docx/Pillow validate embedded PNG bytes/pixels, real inline drawing dimensions and reader save/reopen.')
