"""Read actual browser exports with python-pptx, independently of the JS writer."""
from pathlib import Path
import json
from pptx import Presentation

folder = Path(__file__).resolve().parents[1] / 'work' / 'browser'
native = json.loads((folder / 'slides-clipboard-final.adigun.json').read_text())['document']
deck = Presentation(folder / 'slides-clipboard-final.pptx')
assert len(deck.slides) == len(native['slides']) == 2
for slide, expected in zip(deck.slides, native['slides']):
    vectors = {shape.name: shape for shape in slide.shapes if shape.name.startswith('Adigun shape ')}
    assert len(vectors) == len(expected['shapes'])
    for value in expected['shapes']:
        shape = vectors['Adigun shape ' + value['id']]
        for actual, target in [(shape.left, value['x'] * deck.slide_width),
                               (shape.top, value['y'] * deck.slide_height),
                               (shape.width, value['width'] * deck.slide_width),
                               (shape.height, value['height'] * deck.slide_height)]:
            assert abs(actual - target) <= 3
        assert str(shape.fill.fore_color.rgb).lower() == value['fill'][1:]
        assert str(shape.line.color.rgb).lower() == value['stroke'][1:]
        assert abs(shape.line.width / 12700 - value['lineWidth']) < 0.001
assert native['slides'][0]['shapes'][0]['id'] != native['slides'][0]['shapes'][1]['id']
assert len(native['slides'][1]['shapes']) == 1
print('PASS: independent python-pptx reads distinct pasted editable vectors on both slides with native geometry, fill, outline and width.')
