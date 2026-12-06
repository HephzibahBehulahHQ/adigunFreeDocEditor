"""Independent editable PPTX background/theme reader check."""
from pathlib import Path
import json
from pptx import Presentation
root=Path(__file__).resolve().parents[1]/'work'/'browser'
source=json.loads((root/'slides-design.adigun.json').read_text())['document']['slides']
deck=Presentation(str(root/'slides-design.pptx'))
assert len(deck.slides)==len(source)==2
assert str(deck.slides[0].background.fill.fore_color.rgb)=='2468AC'
assert str(deck.slides[1].background.fill.fore_color.rgb)=='FFFFFF'
named={shape.name:shape for shape in deck.slides[0].shapes}
assert named['Adigun title'].text=='Theme colors'
assert str(named['Adigun title'].text_frame.paragraphs[0].runs[0].font.color.rgb)=='F8FAFC'
assert str(named['Adigun content'].text_frame.paragraphs[0].runs[0].font.color.rgb)=='CBD5E1'
assert str(deck.slides[0].shapes[0].fill.fore_color.rgb)=='334F86'
assert str(deck.slides[0].shapes[1].fill.fore_color.rgb)=='84A7D4'
deck.save(str(root/'slides-design-reader-roundtrip.pptx'))
assert str(Presentation(str(root/'slides-design-reader-roundtrip.pptx')).slides[0].background.fill.fore_color.rgb)=='2468AC'
print('python-pptx verified editable solid background, title/body/accent theme colors and resave')
