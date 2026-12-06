"""Read the actual browser-produced styled editable shapes with python-pptx."""
from pathlib import Path
import json
from pptx import Presentation
root=Path(__file__).resolve().parents[1]/'work'/'browser'
source=json.loads((root/'slides-shape-style.adigun.json').read_text())['document']['slides'][0]['shapes']
deck=Presentation(str(root/'slides-shape-style.pptx'))
named={shape.name:shape for shape in deck.slides[0].shapes}
for shape in source:
    actual=named['Adigun shape '+shape['id']]
    assert str(actual.line.color.rgb)==shape['stroke'][1:].upper()
    assert abs(actual.line.width/12700-shape['lineWidth'])<.001
    if shape['type']=='rectangle':
        assert str(actual.fill.fore_color.rgb)==shape['fill'][1:].upper()
        alpha=actual._element.xpath('./p:spPr/a:ln/a:solidFill/a:srgbClr/a:alpha')
        assert len(alpha)==1 and alpha[0].get('val')=='0'
    assert abs(actual.left/deck.slide_width-shape['x'])<1e-6
    assert abs(actual.top/deck.slide_height-shape['y'])<1e-6
deck.save(str(root/'slides-shape-style-reader-roundtrip.pptx'))
assert len(Presentation(str(root/'slides-shape-style-reader-roundtrip.pptx')).slides[0].shapes)==len(deck.slides[0].shapes)
print('python-pptx verified editable fill/outline/zero-width transparency and immutable geometry/resave')
# The same legacy-vector style engine must preserve independently imported scenes.
imported=Presentation('ui-rebuild/work/browser/slides-held-import/overlay.pptx')
assert len(imported.slides)==2
assert imported.slide_width==9144000 and imported.slide_height==6858000
vectors=[shape for shape in imported.slides[0].shapes if shape.name.startswith('Adigun shape ')]
assert len(vectors)==1 and str(vectors[0].fill.fore_color.rgb)=='123456'
assert vectors[0].line.width==0
pictures=[shape for shape in imported.slides[0].shapes if shape.shape_type==13]
assert len(pictures)==1 and abs(pictures[0].crop_left-.1)<1e-6 and abs(pictures[0].crop_right-.2)<1e-6
assert any(shape.has_text_frame and 'Independent deck' in shape.text for shape in imported.slides[0].shapes)
assert 'Independent speaker notes' in imported.slides[0].notes_slide.notes_text_frame.text
print('python-pptx also verified styled overlay, original imported text/cropped image/notes and 4:3 geometry')
