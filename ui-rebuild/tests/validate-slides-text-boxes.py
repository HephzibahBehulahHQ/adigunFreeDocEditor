"""Independent reader of actual browser-downloaded PPTX text boxes."""
from pathlib import Path
from math import isclose
import json
from pptx import Presentation
from pptx.text.text import Font
from pptx.enum.shapes import MSO_SHAPE_TYPE
root = Path(__file__).resolve().parents[1] / 'work/browser/slides-text-boxes'
results = []
for name, native, empty in [('native-empty', True, True), ('native-typed', True, False), ('imported-empty', False, True), ('imported-typed', False, False)]:
    saved = json.loads((root / (('native-resized' if name == 'native-typed' else name) + '.adigun.json')).read_text())['document']
    slide = saved['slides'][0]
    scene = slide.get('pptxScene')
    expected = slide['textBoxes'][0] if native else scene['objects'][-1]
    deck = Presentation(root / (name + '.pptx'))
    shape_name = ('Adigun text box ' if native else 'Adigun imported text ') + expected['id']
    matches = [s for s in deck.slides[0].shapes if s.name == shape_name]
    assert len(matches) == 1, (name, [s.name for s in deck.slides[0].shapes])
    shape = matches[0]
    assert shape.shape_type == MSO_SHAPE_TYPE.TEXT_BOX, (name, shape.shape_type)
    assert shape.text == expected['text'], (name, shape.text, expected['text'])
    assert (shape.text == '') == empty
    width, height = (40/3, 7.5) if native else (scene['width'], scene['height'])
    for actual, target in [(shape.left.inches, expected['x']*width), (shape.top.inches, expected['y']*height), (shape.width.inches, expected['width']*width), (shape.height.inches, expected['height']*height)]:
        assert isclose(actual, target, abs_tol=2/914400), (name, actual, target)
    assert isclose(shape.text_frame.margin_left.pt, expected.get('margin', 0), abs_tol=.02)
    if empty:
        # Empty paragraphs have no run; their character defaults are endParaRPr.
        end = shape.text_frame.paragraphs[0]._p.find('{http://schemas.openxmlformats.org/drawingml/2006/main}endParaRPr')
        assert end is not None
        font = Font(end)
        assert font.size.pt == 18
        assert font.name == 'Calibri'
        assert str(font.color.rgb) == ('B4C6DE' if native else expected['color'].lstrip('#'))
    if name == 'native-typed':
        assert all(run.font.bold for run in shape.text_frame.paragraphs[0].runs)
        assert shape.text_frame.paragraphs[0].alignment == 2
    assert slide['notes'] in deck.slides[0].notes_slide.notes_text_frame.text
    results.append({'file': name+'.pptx', 'text': shape.text, 'type': str(shape.shape_type)})
assert (root/'original.pptx').read_bytes() == (Path(__file__).resolve().parent/'fixtures/independent-import.pptx').read_bytes()
(root/'independent-reader.json').write_text(json.dumps(results, indent=2))
print(json.dumps(results))
