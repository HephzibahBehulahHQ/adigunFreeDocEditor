"""Independently inspect actual browser-produced editable PPTX anchors."""
from pathlib import Path
import json
from pptx import Presentation
from pptx.enum.text import MSO_ANCHOR
root = Path(__file__).resolve().parents[1] / 'work/browser/slides-vertical-align'
results = []
for name, anchor in [('middle.pptx', MSO_ANCHOR.MIDDLE), ('bottom.pptx', MSO_ANCHOR.BOTTOM), ('top.pptx', MSO_ANCHOR.TOP)]:
    deck = Presentation(root / name)
    boxes = [shape for slide in deck.slides for shape in slide.shapes if shape.has_text_frame and 'Editable body' in shape.text]
    assert len(boxes) == 1, (name, len(boxes))
    box = boxes[0]
    assert box.text_frame.vertical_anchor == anchor, (name, box.text_frame.vertical_anchor)
    assert 'Second paragraph' in box.text
    first_run = box.text_frame.paragraphs[0].runs[0]
    assert first_run.font.italic is True
    assert first_run.font.size.pt == 20
    assert str(first_run.font.color.rgb) == '884422'
    assert len(deck.slides) == 2
    results.append({'file': name, 'slides': len(deck.slides), 'anchor': str(box.text_frame.vertical_anchor), 'text': box.text, 'italic': first_run.font.italic, 'size': first_run.font.size.pt, 'color': str(first_run.font.color.rgb)})
(root / 'independent-reader-report.json').write_text(json.dumps(results, indent=2))
print(json.dumps(results))
