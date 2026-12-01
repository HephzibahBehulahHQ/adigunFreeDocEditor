"""Independent PNG pixel/metadata and ZIP reader validation."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from PIL import Image
work = Path(__file__).resolve().parents[1] / 'work' / 'metadata'
with Image.open(work / 'source.png') as source, Image.open(work / 'cleaned.png') as cleaned:
    source.load()
    cleaned.load()
    assert source.size == cleaned.size == (320, 180)
    assert source.mode == cleaned.mode == 'RGB'
    assert source.tobytes() == cleaned.tobytes()
    assert source.info['Author'] == 'Sample Author'
    assert source.info['Creation Time'] == '2026-12-01'
    assert 'Software' in source.info
    assert not any(key in cleaned.info for key in ('Author', 'Creation Time', 'Software', 'exif'))
    with ZipFile(work / 'renamed.zip') as archive:
        assert archive.testzip() is None
        assert archive.namelist() == ['Final_Photo.png']
        data = archive.read('Final_Photo.png')
        assert data == (work / 'cleaned.png').read_bytes()
        with Image.open(BytesIO(data)) as reopened:
            reopened.load()
            assert reopened.tobytes() == source.tobytes()
print('PASS: independent Pillow pixel equality/metadata removal and Python ZIP CRC/content/save/reopen.')
