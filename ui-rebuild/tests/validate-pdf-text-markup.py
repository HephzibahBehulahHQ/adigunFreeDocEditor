"""Independent selected-text annotation reader; not OCR or an external visual renderer."""
from pathlib import Path
import json
from pypdf import PdfReader
root=Path(__file__).parent.parent/'work'/'browser'
original=PdfReader(root/'pdf-text-markup-original.pdf')
def annotations(pdf):return [item.get_object() for item in pdf.pages[0].get('/Annots',[])]
for name,count in [('highlight',1),('underline',2),('strikeout',3),('undo',2),('redo',3),('reopened',3)]:
 pdf=PdfReader(root/('pdf-text-markup-'+name+'.pdf'));assert len(pdf.pages)==3 and len(annotations(pdf))==count
 for page in range(3):assert pdf.pages[page].get_contents().get_data()==original.pages[page].get_contents().get_data()
 for index,annotation in enumerate(annotations(pdf)):
  assert annotation['/Subtype']==['/Highlight','/Underline','/StrikeOut'][index]
  assert len(annotation['/QuadPoints'])>=8 and len(annotation['/QuadPoints'])%8==0
  assert [float(value) for value in annotation['/C']]==([1,.35,.65] if index==0 else [.2,.55,1])
  rect=[float(value) for value in annotation['/Rect']];assert rect[2]>rect[0] and rect[3]>rect[1]
  quad=[float(value) for value in annotation['/QuadPoints']]
  for x,y in zip(quad[::2],quad[1::2]):assert rect[0]-.001<=x<=rect[2]+.001 and rect[1]-.001<=y<=rect[3]+.001
  appearance=annotation['/AP']['/N'].get_object();assert appearance['/Subtype']=='/Form';commands=appearance.get_data();assert b' Do' not in commands
  assert (b' re f' in commands) if index==0 else (b' l S' in commands)
report={'reader':'pypdf','standardSelectedTextAnnotations':['Highlight','Underline','StrikeOut'],'quadPointsAndBounds':True,'vectorAppearances':True,'originalPageStreamsUnchanged':True,'undoRedo':True,'nativeReopen':True,'scope':'Selected text geometry annotations; no content editing, OCR or complete WPS visual-parity claim.'}
(root/'pdf-text-markup-reader-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
