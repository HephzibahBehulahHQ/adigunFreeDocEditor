"""Read actual browser-produced alignment exports using independent python-pptx."""
from pathlib import Path
import json
from pptx import Presentation
from pptx.enum.text import PP_ALIGN
root = Path(__file__).resolve().parents[1] / 'work/browser/slides-paragraph-apply'
results = []
for name, needle, expected in [('native-edited.pptx', 'abc', [PP_ALIGN.RIGHT, PP_ALIGN.RIGHT, PP_ALIGN.JUSTIFY]), ('imported-edited.pptx', 'Editable body', [PP_ALIGN.CENTER, PP_ALIGN.CENTER])]:
    deck = Presentation(root / name)
    shapes = [shape for slide in deck.slides for shape in slide.shapes if shape.has_text_frame and needle in shape.text]
    assert len(shapes) == 1, (name, len(shapes))
    paragraphs = list(shapes[0].text_frame.paragraphs)
    assert [p.alignment for p in paragraphs] == expected, (name, [p.alignment for p in paragraphs])
    results.append({'file': name, 'slides': len(deck.slides), 'text': shapes[0].text, 'alignments': [str(p.alignment) for p in paragraphs]})
(root / 'independent-reader-report.json').write_text(json.dumps(results, indent=2))
print(json.dumps(results))
