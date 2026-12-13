"""Independent reader of actual browser-generated PDF Squiggly downloads."""
from pathlib import Path
import json
from pypdf import PdfReader
from pypdf.generic import ContentStream
root=Path(__file__).parent.parent/'work'/'browser'
original=(root/'pdf-squiggly-original.pdf').read_bytes();modified=(root/'pdf-squiggly-selected.pdf').read_bytes()
assert (root/'pdf-squiggly-undo.pdf').read_bytes()==original
assert (root/'pdf-squiggly-stale-refused.pdf').read_bytes()==original
for name in ['redo','native-reopened','laptop-reopened']:assert (root/f'pdf-squiggly-{name}.pdf').read_bytes()==modified
before=PdfReader(root/'pdf-squiggly-original.pdf');after=PdfReader(root/'pdf-squiggly-selected.pdf');assert len(before.pages)==len(after.pages)==3
for left,right in zip(before.pages,after.pages):assert left.get_contents().get_data()==right.get_contents().get_data()
after_annots=[item.get_object() for item in after.pages[0]['/Annots']];assert len(after_annots)==1
a=after_annots[0];assert a['/Subtype']=='/Squiggly';assert len(a['/QuadPoints'])==8
rect=list(map(float,a['/Rect']));quad=list(map(float,a['/QuadPoints']));assert rect[2]>rect[0] and rect[3]>rect[1]
for x,y in zip(quad[::2],quad[1::2]):assert rect[0]-.001<=x<=rect[2]+.001 and rect[1]-.001<=y<=rect[3]+.001
appearance=a['/AP']['/N'].get_object();assert appearance['/Subtype']=='/Form';assert '/XObject' not in appearance.get('/Resources',{})
operations=ContentStream(appearance,after).operations;curves=[operands for operands,operator in operations if operator==b'c'];assert 2<=len(curves)<=256
assert not any(operator in [b'Do',b'BI',b'EI'] for _,operator in operations)
width,height=rect[2]-rect[0],rect[3]-rect[1]
for operands in curves:
 for x,y in zip(operands[::2],operands[1::2]):assert -.001<=float(x)<=width+.001 and -.001<=float(y)<=height+.001
report={'reader':'pypdf','actualBrowserDownloads':True,'standardSquigglyWithQuadPoints':True,'boundedVectorWave':True,'pageStreamsUnchanged':True,'exactUndoRedoAndNativeLaptopReopen':True}
(root/'pdf-squiggly-reader-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
