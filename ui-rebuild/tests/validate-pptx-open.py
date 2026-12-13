"""Independent reader of a real imported, edited and browser-downloaded deck."""
import json
from pathlib import Path
from zipfile import ZipFile
from pptx import Presentation
from PIL import Image
from io import BytesIO
root=Path(__file__).resolve().parent.parent/'work/browser/pptx-open'
source=json.loads((root/'edited.adigun.json').read_text())['document']
deck=Presentation(root/'edited.pptx')
assert len(deck.slides)==len(source['slides'])==2
assert deck.slide_width==9144000 and deck.slide_height==6858000
for slide,expected in zip(deck.slides,source['slides']):
    assert slide.notes_slide.notes_text_frame.text.strip()==expected['notes'].strip()
    for index,obj in enumerate(expected['pptxScene']['objects']):
        kind=obj['kind']; identity=obj['id'] if kind=='text' else str(index)
        expected_name='Adigun imported '+kind+' '+identity
        matches=[shape for shape in slide.shapes if shape.name==expected_name]
        assert len(matches)==1, (expected_name, [shape.name for shape in slide.shapes])
        shape=matches[0]
        assert abs(shape.left-obj['x']*deck.slide_width)<=1
        assert abs(shape.top-obj['y']*deck.slide_height)<=1
        if kind=='text':
            assert shape.has_text_frame and shape.text.replace('\v','\n')==obj['text']
        elif kind=='image':
            image=Image.open(BytesIO(shape.image.blob)); image.load(); assert image.size==(16,12)
            assert abs(shape.crop_left-.1)<.00001 and abs(shape.crop_right-.2)<.00001
with ZipFile(root/'edited.pptx') as package: assert package.testzip() is None
assert (root/'original.pptx').read_bytes()==(Path(__file__).parent/'fixtures/independent-import.pptx').read_bytes()
print('Independent python-pptx/Pillow validate imported edited deck, dimensions, text, notes, image bytes, geometry and crop')
