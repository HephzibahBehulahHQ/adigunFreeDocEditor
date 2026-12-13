"""Independent actual-download reader; native pointer coordinates, no app/PDF.js conversion helper."""
from pathlib import Path
import json,base64
from pypdf import PdfReader
from pypdf.generic import ContentStream
root=Path(__file__).parent.parent/'work'/'browser'/'oval';report=json.loads((root/'report.json').read_text());before=PdfReader(root/'original.pdf');baseline=[ref.get_object() for ref in before.pages[0]['/Annots']]
assert [a['/Subtype'] for a in baseline]==['/Text','/Square','/Highlight'];assert len(before.pages)==3
assert (root/'cancelled.pdf').read_bytes()==(root/'original.pdf').read_bytes()
page=before.pages[0];crop=list(map(float,page.cropbox));media=list(map(float,page.mediabox));unit=float(page.get('/UserUnit',1));intrinsic=int(page.get('/Rotate',0))%360;assert crop==media and unit>0
matrix=report['matrix'];assert len(matrix)==12
for index,case in enumerate(matrix):
 rotation,zoom=case['rotation'],case['zoom'];assert (rotation,zoom)==[(r,z) for r in [0,90,180,270] for z in [25,125,200]][index]
 pdf=PdfReader(root/case['file']);assert len(pdf.pages)==3;annotations=[ref.get_object() for ref in pdf.pages[0]['/Annots']];assert len(annotations)==case['annotations']==index+4
 for left,right in zip(before.pages,pdf.pages):assert left.get_contents().get_data()==right.get_contents().get_data()
 for old,new in zip(baseline,annotations[:3]):
  for key in ['/Subtype','/Rect','/C','/Contents','/NM']:assert old.get(key)==new.get(key)
  assert old['/AP']['/N'].get_object().get_data()==new['/AP']['/N'].get_object().get_data()
 total=(intrinsic+rotation)%360;width,height=crop[2]-crop[0],crop[3]-crop[1];scale=zoom/100*unit;vw,vh=((height,width) if total%180 else (width,height));vw*=scale;vh*=scale
 observed=case['observed'];canvas=observed['canvas'];assert abs(canvas['width']-vw)<1 and abs(canvas['height']-vh)<1
 points=[]
 for position in [observed['drag']['start'],observed['drag']['end']]:
  u=(position['x']-canvas['x'])*vw/canvas['width']/scale;v=(position['y']-canvas['y'])*vh/canvas['height']/scale
  if total==0:point=(crop[0]+u,crop[3]-v)
  elif total==90:point=(crop[0]+v,crop[1]+u)
  elif total==180:point=(crop[2]-u,crop[1]+v)
  else:point=(crop[2]-v,crop[3]-u)
  points.append(point)
 expected=[min(p[0] for p in points),min(p[1] for p in points),max(p[0] for p in points),max(p[1] for p in points)];actual=list(map(float,annotations[-1]['/Rect']));assert all(abs(value-expected[i])<.01 for i,value in enumerate(actual)),(rotation,zoom,actual,expected)
 for annotation in annotations[3:]:
  assert annotation['/Subtype']=='/Circle' and annotation['/F']==4 and '/QuadPoints' not in annotation and annotation['/BS']['/S']=='/S'
  rect=list(map(float,annotation['/Rect']));w,h=rect[2]-rect[0],rect[3]-rect[1];stroke=min(2,w*.25,h*.25);assert abs(float(annotation['/BS']['/W'])-stroke)<.00001
  appearance=annotation['/AP']['/N'].get_object();assert appearance['/Subtype']=='/Form';assert all(abs(float(value)-[0,0,w,h][i])<.001 for i,value in enumerate(appearance['/BBox']));assert '/XObject' not in appearance.get('/Resources',{})
  operations=ContentStream(appearance,pdf).operations;curves=[values for values,operator in operations if operator==b'c'];assert len(curves)==4
  assert sum(operator==b'h' for _,operator in operations)==1 and sum(operator==b'S' for _,operator in operations)==1;assert not any(operator in [b'Do',b'BI',b'f',b're'] for _,operator in operations)
  for values in curves:
   for x,y in zip(values[::2],values[1::2]):assert stroke/2-.001<=float(x)<=w-stroke/2+.001 and stroke/2-.001<=float(y)<=h-stroke/2+.001
  endpoints=[[w/2,h-stroke/2],[stroke/2,h/2],[w/2,stroke/2],[w-stroke/2,h/2]]
  for values,expected_end in zip(curves,endpoints):assert all(abs(float(value)-expected_end[i])<.001 for i,value in enumerate(values[-2:]))
final=(root/'final.pdf').read_bytes();assert (root/'undo.pdf').read_bytes()==(root/'before-last.pdf').read_bytes()
for name in ['redo.pdf','native-reopened.pdf','laptop-reopened.pdf']:assert (root/name).read_bytes()==final
native=json.loads((root/'native.adigun.json').read_text());assert base64.b64decode(native['document']['pdfSource']['data'])==final
guard=json.loads((root/'guard-report.json').read_text());assert guard['ownBusyCommits'] and guard['realAsyncEngine'] and guard['accountClaim'] is False and not guard['errors']
guard_pdf=PdfReader(root/'guard-own-busy.pdf');assert len(guard_pdf.pages)==3
guard_annotations=[ref.get_object() for ref in guard_pdf.pages[0]['/Annots']];assert [a['/Subtype'] for a in guard_annotations]==['/Text','/Square','/Highlight','/Circle']
assert len([1 for _,operator in ContentStream(guard_annotations[-1]['/AP']['/N'].get_object(),guard_pdf).operations if operator==b'c'])==4
result={'reader':'pypdf','actualDownloads':True,'matrixCases':12,'finalAnnotations':15,'independentPointerGeometryUnderPoint01':True,'standardCircleFourInsetCubics':True,'unfilledSolidVectorPaint':True,'existingAnnotationsAndPageStreamsPreserved':True,'exactUndoRedoNativeLaptop':True,'guardOwnBusyActualCircle':True}
(root/'reader-report.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
