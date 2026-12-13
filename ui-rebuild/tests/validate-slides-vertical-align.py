"""Independently inspect actual browser-produced editable PPTX anchors."""
from pathlib import Path
import json
from math import isclose
from pptx import Presentation
from pptx.enum.text import MSO_ANCHOR
root = Path(__file__).resolve().parents[1] / 'work/browser/slides-vertical-align'
baseline = json.loads((root / 'middle.adigun.json').read_text())['document']
scene = baseline['slides'][0]['pptxScene']
expected = next(obj for obj in scene['objects'] if obj['kind'] == 'text' and 'Editable body' in obj['text'])
results = []
for name, anchor in [('middle.pptx', MSO_ANCHOR.MIDDLE), ('bottom.pptx', MSO_ANCHOR.BOTTOM), ('top.pptx', MSO_ANCHOR.TOP)]:
    deck = Presentation(root / name)
    boxes = [shape for slide in deck.slides for shape in slide.shapes if shape.has_text_frame and 'Editable body' in shape.text]
    assert len(boxes) == 1, (name, len(boxes))
    box = boxes[0]
    assert box.text_frame.vertical_anchor == anchor, (name, box.text_frame.vertical_anchor)
    assert 'Second paragraph' in box.text
    for actual, wanted in [(box.left.inches, expected['x'] * scene['width']), (box.top.inches, expected['y'] * scene['height']), (box.width.inches, expected['width'] * scene['width']), (box.height.inches, expected['height'] * scene['height'])]:
        assert isclose(actual, wanted, abs_tol=2 / 914400), (name, actual, wanted)
    assert isclose(box.rotation, expected.get('rotation', 0), abs_tol=1e-6)
    assert len(deck.slides[0].shapes) == len(scene['objects'])
    assert 'Independent speaker notes' in deck.slides[0].notes_slide.notes_text_frame.text
    first_run = box.text_frame.paragraphs[0].runs[0]
    assert first_run.font.italic is True
    assert first_run.font.size.pt == 20
    assert str(first_run.font.color.rgb) == '884422'
    assert len(deck.slides) == 2
    results.append({'file': name, 'slides': len(deck.slides), 'anchor': str(box.text_frame.vertical_anchor), 'text': box.text, 'italic': first_run.font.italic, 'size': first_run.font.size.pt, 'color': str(first_run.font.color.rgb), 'geometryMatches': True, 'notesRetained': True})
(root / 'independent-reader-report.json').write_text(json.dumps(results, indent=2))
print(json.dumps(results))
