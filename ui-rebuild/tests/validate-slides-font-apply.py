"""Independent python-pptx reader for actual browser Font Apply downloads."""
from pathlib import Path
from pptx import Presentation
import json
root = Path(__file__).resolve().parents[1] / 'work/browser/slides-font-apply'
results = []
for filename, needle, size, color in [('native-edited.pptx', 'Native title', 31.5, '123456'), ('imported-edited.pptx', 'Editable body', 29, '654321')]:
    deck = Presentation(root / filename)
    matches = [shape for slide in deck.slides for shape in slide.shapes if shape.has_text_frame and needle in shape.text]
    assert len(matches) == 1, (filename, len(matches))
    runs = [run for paragraph in matches[0].text_frame.paragraphs for run in paragraph.runs if run.text]
    assert runs
    for run in runs:
        assert run.font.name == 'Arial', (filename, run.text, run.font.name)
        assert run.font.size.pt == size, (filename, run.text, run.font.size)
        assert run.font.bold and run.font.italic, (filename, run.text)
        assert str(run.font.color.rgb) == color, (filename, run.text, run.font.color.rgb)
    results.append({'file': filename, 'slides': len(deck.slides), 'matchedText': matches[0].text, 'runs': len(runs), 'font': 'Arial', 'size': size, 'color': color, 'bold': True, 'italic': True})
(root / 'independent-reader-report.json').write_text(json.dumps(results, indent=2))
print(json.dumps(results))
