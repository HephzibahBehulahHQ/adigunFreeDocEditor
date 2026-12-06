"""Independent python-pptx confirms a real editable gradient, not a background image."""
from pathlib import Path
import json
from pptx import Presentation
from pptx.enum.dml import MSO_FILL_TYPE
from zipfile import ZipFile
root=Path(__file__).resolve().parents[1]/'work'/'browser'
source=json.loads((root/'slides-gradient.adigun.json').read_text())['document']['slides'][0]['background']
deck=Presentation(str(root/'slides-gradient.pptx'))
fill=deck.slides[0].background.fill
assert fill.type==MSO_FILL_TYPE.GRADIENT
stops=list(fill.gradient_stops)
assert len(stops)==2 and stops[0].position==0 and stops[1].position==1
assert str(stops[0].color.rgb)==source['color'][1:].upper()
assert str(stops[1].color.rgb)==source['endColor'][1:].upper()
assert fill.gradient_angle==(90-source['angle'])%360
with ZipFile(root/'slides-gradient.pptx') as package:
    assert not any(name.startswith('ppt/media/') and not name.endswith('/') for name in package.namelist())
deck.save(str(root/'slides-gradient-reader-roundtrip.pptx'))
assert Presentation(str(root/'slides-gradient-reader-roundtrip.pptx')).slides[0].background.fill.type==MSO_FILL_TYPE.GRADIENT
print('python-pptx verified editable gradient stops/angle with no raster replacement and resave')
