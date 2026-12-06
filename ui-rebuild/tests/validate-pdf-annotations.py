"""Independent standard-annotation reader, not a WPS renderer or text-selection claim."""
from pathlib import Path
import json
from pypdf import PdfReader
root=Path(__file__).parent.parent/'work'/'browser'
read=lambda name:PdfReader(root/name)
def annotations(pdf):return [item.get_object() for item in pdf.pages[0].get('/Annots',[])]
base=read('pdf-area-undo.pdf');highlight=read('pdf-area-highlight.pdf');rectangle=read('pdf-area-rectangle.pdf');reopened=read('pdf-area-reopened.pdf');redo=read('pdf-area-redo.pdf')
assert not annotations(base)
assert len(annotations(highlight))==1 and len(annotations(redo))==1
assert len(annotations(rectangle))==2 and len(annotations(reopened))==2
for pdf in [highlight,rectangle,reopened,redo]:
 assert len(pdf.pages)==3
 assert pdf.pages[0].get_contents().get_data()==base.pages[0].get_contents().get_data(), 'Annotations must not flatten/replace page content'
 for annotation in annotations(pdf):
  subtype=annotation['/Subtype'];assert subtype in ['/Highlight','/Square']
  assert annotation['/NM'].startswith('Adigun-') and annotation['/F']==4
  rect=[float(value) for value in annotation['/Rect']];assert rect[2]>rect[0] and rect[3]>rect[1]
  appearance=annotation['/AP']['/N'].get_object();assert appearance['/Subtype']=='/Form'
  commands=appearance.get_data();assert b' re ' in commands and b' Do' not in commands
  assert '/ExtGState' in appearance['/Resources']
  if subtype=='/Highlight':
   assert len(annotation['/QuadPoints'])==8
   assert [float(value) for value in annotation['/C']]==[1,.85,0]
   assert float(annotation['/CA'])==.35
   assert b' re f' in commands
  else:assert b' re S' in commands
assert rectangle.pages[0].rotation==90
report={'reader':'pypdf','standardAnnotations':['Highlight','Square'],'appearance':'independent vector Form streams','unchangedPageContent':True,'annotationsPersistNativeReopen':True,'undoRedo':True,'scope':'Area highlights, not text-selection highlighting; no existing-area-annotation editor or signature-preservation claim.'}
(root/'pdf-annotations-reader-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
