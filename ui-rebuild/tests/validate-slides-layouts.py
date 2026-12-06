"""Independent reader validates actual editable built-in layout boxes and hidden-content behavior."""
from pathlib import Path
import json
from pptx import Presentation
root=Path(__file__).resolve().parents[1]/'work'/'browser'
source=json.loads((root/'slides-layouts.adigun.json').read_text())['document']['slides']
deck=Presentation(str(root/'slides-layouts.pptx'))
assert len(deck.slides)==len(source)==7
geometry={'Title Slide':(1,2),'Title and Content':(1.45,1.45),'Section Header':(1.2,2.4)}
for i,(slide,saved) in enumerate(zip(deck.slides,source)):
    named={shape.name:shape for shape in slide.shapes}
    if saved.get('layout')=='Blank':
        assert 'Adigun title' not in named and 'Adigun content' not in named
        assert len(slide.shapes)==len(saved.get('shapes',[]))
    else:
        title=named['Adigun title'];assert title.text==saved['title']
        x,y=geometry.get(saved.get('layout'),(1.45,1.45))
        assert abs(title.left-x*914400)<4 and abs(title.top-y*914400)<4
        assert named['Adigun content'].text==saved['subtitle']
assert source[0]['title']=='Own layout title'
assert 'Own speaker notes' in deck.slides[0].notes_slide.notes_text_frame.text
deck.save(str(root/'slides-layouts-reader-roundtrip.pptx'))
assert len(Presentation(str(root/'slides-layouts-reader-roundtrip.pptx')).slides)==7
print('python-pptx verified editable template boxes/text, true blank pages, retained notes and resave')
