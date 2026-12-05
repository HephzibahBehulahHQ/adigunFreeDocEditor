"""Read genuine browser-downloaded PowerPoint with an independent Office reader."""
import json
from pathlib import Path
from zipfile import ZipFile
from pptx import Presentation
root = Path(__file__).resolve().parent.parent / 'work/browser'
for stem in ['slides-edited', 'slides-blank']:
    source = json.loads((root / (stem + '.adigun.json')).read_text())['document']
    file = root / (stem + '.pptx')
    with ZipFile(file) as package:
        assert package.testzip() is None
        assert 'ppt/presentation.xml' in package.namelist()
    deck = Presentation(file)
    assert len(deck.slides) == len(source['slides'])
    assert abs(deck.slide_width / deck.slide_height - 16 / 9) < 0.0001
    for slide, expected in zip(deck.slides, source['slides']):
        assert slide.shapes[2].has_text_frame and slide.shapes[2].text == expected['title']
        assert slide.shapes[3].has_text_frame and slide.shapes[3].text == expected['subtitle']
        assert slide.notes_slide.notes_text_frame.text.strip() == expected['notes'].strip()
        assert not any(shape.shape_type == 13 for shape in slide.shapes), 'Text must be editable text shapes, not a screenshot.'
    roundtrip = root / (stem + '-reader-roundtrip.pptx')
    deck.save(roundtrip)
    again = Presentation(roundtrip)
    assert [s.shapes[2].text for s in again.slides] == [s['title'] for s in source['slides']]
    assert [s.shapes[3].text for s in again.slides] == [s['subtitle'] for s in source['slides']]
print('PASS: independent python-pptx validates edited and truly empty browser-downloaded decks, editable text/order/notes, geometry and reader save/reopen.')
