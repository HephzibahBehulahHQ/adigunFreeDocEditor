"""Read literal text and original image bytes from actual generated PPTX; no execution."""
from pathlib import Path
from math import isclose
import base64
import json
from pptx import Presentation
root = Path(__file__).resolve().parents[1] / 'work/raster-security'
manifest = json.loads((root/'manifest.json').read_text())
results = []
for case in manifest['cases']:
    deck = Presentation(root/case['file'])
    matches = [s for s in deck.slides[0].shapes if s.has_text_frame and s.text == case['text']]
    assert len(matches) == 1, (case['file'], [s.text for s in deck.slides[0].shapes if s.has_text_frame])
    shape = matches[0]
    for actual, expected in [(shape.left.inches, case['geometry']['x']*case['width']), (shape.top.inches, case['geometry']['y']*case['height']), (shape.width.inches, case['geometry']['width']*case['width']), (shape.height.inches, case['geometry']['height']*case['height'])]:
        assert isclose(actual, expected, abs_tol=2/914400), (case['file'], actual, expected)
    assert 'Keep notes' in deck.slides[0].notes_slide.notes_text_frame.text
    if case['imported']:
        pictures = [s for s in deck.slides[0].shapes if s.shape_type == 13]
        assert len(pictures) == 1
        assert pictures[0].image.blob == base64.b64decode(manifest['png'].split(',')[1])
    else:
        assert any(s.has_text_frame and s.text == case['originalText'] for s in deck.slides[0].shapes)
    saved = json.loads((root/case['file'].replace('.pptx','.adigun.json')).read_text())['document']
    source = saved['slides'][0]['pptxScene']['objects'][0] if case['imported'] else saved['slides'][0]['textBoxes'][0]
    assert source['text'] == case['text']
    results.append({'file': case['file'], 'literalTextRetained': True, 'geometryNotesRetained': True, 'imageBytesRetained': case['imported']})
(root/'independent-reader.json').write_text(json.dumps(results, indent=2))
print(json.dumps(results))
