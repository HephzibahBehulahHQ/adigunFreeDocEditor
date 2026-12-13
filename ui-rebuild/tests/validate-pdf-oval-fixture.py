"""Independent pypdf engine fixture check, not browser/account/live evidence."""
from pathlib import Path
import json
from pypdf import PdfReader
from pypdf.generic import ContentStream
root=Path(__file__).parent.parent/'work'/'pdf-oval-unit';before=PdfReader(root/'original.pdf');after=PdfReader(root/'oval.pdf')
assert len(before.pages)==len(after.pages)==3
for left,right in zip(before.pages,after.pages):assert left.get_contents().get_data()==right.get_contents().get_data()
original=[ref.get_object() for ref in before.pages[0]['/Annots']];annotations=[ref.get_object() for ref in after.pages[0]['/Annots']]
assert [a['/Subtype'] for a in annotations]==['/Text','/Square','/Highlight','/Circle']
for old,new in zip(original,annotations[:3]):
 for key in ['/Subtype','/Rect','/Contents','/C','/NM']:assert old.get(key)==new.get(key)
 assert old['/AP']['/N'].get_object().get_data()==new['/AP']['/N'].get_object().get_data()
a=annotations[-1];assert list(map(float,a['/Rect']))==[60,500,300,560];assert list(map(float,a['/C']))==[.2,.55,1];assert a['/F']==4 and a['/BS']['/S']=='/S'
appearance=a['/AP']['/N'].get_object();assert appearance['/Subtype']=='/Form' and list(appearance['/BBox'])==[0,0,240,60];assert '/XObject' not in appearance.get('/Resources',{})
ops=ContentStream(appearance,after).operations;curves=[values for values,operator in ops if operator==b'c'];assert len(curves)==4
assert sum(operator==b'h' for _,operator in ops)==1 and sum(operator==b'S' for _,operator in ops)==1
assert not any(operator in [b'Do',b'BI',b'f',b're'] for _,operator in ops)
assert [float(values[0]) for values,operator in ops if operator==b'w']==[2]
for values in curves:
 for x,y in zip(values[::2],values[1::2]):assert 1<=float(x)<=239 and 1<=float(y)<=59
# Standard four-quadrant ellipse endpoints in its local Form coordinate system.
assert [[float(v) for v in values[-2:]] for values in curves]==[[120,59],[1,30],[120,1],[239,30]]
report={'reader':'pypdf','fixture':'engine-generated only','standardCircleEllipse':True,'fourBoundedCubicSegments':True,'unfilledSolidVectorPaint':True,'originalPageStreamsAndAnnotationsPreserved':True}
(root/'reader-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
