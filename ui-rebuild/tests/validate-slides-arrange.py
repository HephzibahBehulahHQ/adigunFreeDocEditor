"""Independent python-pptx reader: run after browser-slides-arrange.mjs."""
from pathlib import Path
import json
from pptx import Presentation
root=Path(__file__).resolve().parents[1]/'work'/'browser'
source=json.loads((root/'slides-arrange-final.adigun.json').read_text())['document']['slides'][0]
deck=Presentation(str(root/'slides-arrange.pptx'))
slide=deck.slides[0]
named={shape.name:shape for shape in slide.shapes}
for shape in source['shapes']:
    actual=named['Adigun shape '+shape['id']]
    for key,expected in [('left',shape['x']*int(deck.slide_width)),('top',shape['y']*int(deck.slide_height)),('width',shape['width']*int(deck.slide_width)),('height',shape['height']*int(deck.slide_height))]:
        assert abs(getattr(actual,key)-expected)<4,(shape['id'],key,getattr(actual,key),expected)
    assert str(actual.fill.fore_color.rgb).lower()==shape['fill'][1:].lower()
order=[shape.name for shape in slide.shapes if shape.name.startswith('Adigun shape ')]
assert order==['Adigun shape '+shape['id'] for shape in source['shapes']]
assert order[-1]=='Adigun shape a'
assert list(slide.shapes).index(named['Adigun shape a'])>list(slide.shapes).index(named['Adigun content'])
deck.save(str(root/'slides-arrange-reader-roundtrip.pptx'))
assert len(Presentation(str(root/'slides-arrange-reader-roundtrip.pptx')).slides)==1
print('python-pptx verified editable shape geometry, style, text layering and save/reopen')
