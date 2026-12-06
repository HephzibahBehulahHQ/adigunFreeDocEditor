"""Independent Pillow check of actual browser crop rendering, not source metadata."""
import json
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent.parent/'work/browser/pptx-scene'
reports=json.loads((root/'report.json').read_text())
for report in reports:
    with Image.open(root/report['screenshot']) as image:
        image.load()
        color=image.convert('RGB').getpixel(tuple(report['cropCenter']))
        assert color==(0,0,255),(report['width'],color)
print(json.dumps({'screenshots':len(reports),'actualCroppedRasterPixelsBlue':True}))
