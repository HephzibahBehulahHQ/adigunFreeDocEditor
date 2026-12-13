"""Independent reader of actual Picture-insertion browser downloads."""
from pathlib import Path
from math import isclose
import base64
import hashlib
import json
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
root = Path(__file__).resolve().parents[1] / 'work/browser/slides-pictures'
results = []
for name, imported, fixture in [('native-ordered', False, 'original.png'), ('default-jpeg', False, 'original.jpg'), ('imported-picture', True, 'original.png')]:
    saved_name = 'default-edited' if name == 'default-jpeg' else name
    document = json.loads((root/(saved_name+'.adigun.json')).read_text())['document']
    source = document['slides'][0]
    scene = source.get('pptxScene')
    expected = scene['objects'][-1] if imported else source['pictures'][0]
    deck = Presentation(root/(name+'.pptx'))
    pictures = [shape for shape in deck.slides[0].shapes if shape.shape_type == MSO_SHAPE_TYPE.PICTURE]
    original_bytes = (Path(__file__).resolve().parent/'fixtures/slides-pictures'/fixture).read_bytes()
    matches = [shape for shape in pictures if shape.image.blob == original_bytes]
    assert len(matches) == 1, (name, len(matches))
    shape = matches[0]
    assert base64.b64decode(expected['src'].split(',')[1]) == original_bytes
    width,height = (scene['width'],scene['height']) if imported else (40/3,7.5)
    for actual,wanted in [(shape.left.inches,expected['x']*width),(shape.top.inches,expected['y']*height),(shape.width.inches,expected['width']*width),(shape.height.inches,expected['height']*height)]:
        assert isclose(actual,wanted,abs_tol=2/914400), (name,actual,wanted)
    assert shape._element.nvPicPr.cNvPr.get('descr') == expected['alt']
    assert source['notes'] in deck.slides[0].notes_slide.notes_text_frame.text
    if name == 'default-jpeg':
        assert source['title'] == 'Edited fixed title'
        assert any(item.has_text_frame and item.text == source['title'] for item in deck.slides[0].shapes)
    if not imported:
        actual_order = [item.name for item in deck.slides[0].shapes if item.name.startswith(('Adigun text box ','Adigun picture '))]
        by_id = {item['id']:item for item in source.get('textBoxes',[])+source.get('pictures',[])}
        expected_order = [('Adigun picture ' if by_id[key]['kind']=='image' else 'Adigun text box ')+key for key in source['freeObjectOrder']]
        assert actual_order == expected_order, (name,actual_order,expected_order)
    results.append({'file':name+'.pptx','originalImageSHA256':hashlib.sha256(original_bytes).hexdigest(),'geometryAltNotesOrderRetained':True})
assert (root/'original.pptx').read_bytes() == (Path(__file__).resolve().parent/'fixtures/independent-import.pptx').read_bytes()
(root/'independent-reader.json').write_text(json.dumps(results,indent=2))
print(json.dumps(results))
