"""Independent pypdf validation of engine-generated Squiggly; no browser/visual claim."""
from pathlib import Path
import json
from pypdf import PdfReader
from pypdf.generic import ContentStream
root=Path(__file__).parent.parent/'work'/'pdf-squiggly-unit'
original=PdfReader(root/'original.pdf');underlined=PdfReader(root/'underlined.pdf');result=PdfReader(root/'squiggly.pdf')
assert len(original.pages)==len(result.pages)==3
for before,after in zip(original.pages,result.pages):assert before.get_contents().get_data()==after.get_contents().get_data()
annots=[ref.get_object() for ref in result.pages[0]['/Annots']]
assert [annotation['/Subtype'] for annotation in annots]==['/Text','/Underline','/Squiggly']
for field in ['/Contents','/Rect','/C','/Name','/NM']:
 assert original.pages[0]['/Annots'][0].get_object().get(field)==annots[0].get(field)
assert underlined.pages[0]['/Annots'][1].get_object()['/QuadPoints']==annots[1]['/QuadPoints']
a=annots[2];assert [float(value) for value in a['/Rect']]==[60,620,310,670];assert len(a['/QuadPoints'])==16
assert [float(value) for value in a['/C']]==[.2,.55,1];assert a['/F']==4
appearance=a['/AP']['/N'].get_object();assert appearance['/Subtype']=='/Form';assert list(appearance['/BBox'])==[0,0,250,50]
assert '/XObject' not in appearance.get('/Resources',{})
operations=ContentStream(appearance,result).operations
curves=[operands for operands,operator in operations if operator==b'c'];assert 4<=len(curves)<=512
assert sum(operator==b'S' for _,operator in operations)==2
assert not any(operator in [b'Do',b'BI',b'EI'] for _,operator in operations)
for operands in curves:
 assert len(operands)==6
 for x,y in zip(operands[::2],operands[1::2]):assert 0<=float(x)<=250 and 0<=float(y)<=50
assert len({float(operands[1]) for operands in curves})>=4
report={'reader':'pypdf','fixture':'engine-generated, not browser','subtype':'Squiggly','quadPoints':16,'boundedCubicWaveSegments':len(curves),'originalPageStreamsUnchanged':True,'existingNoteAndUnderlinePreserved':True,'noRasterXObject':True}
(root/'reader-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
