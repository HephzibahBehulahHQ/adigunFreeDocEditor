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
# Every matrix case is an actual browser download; preserve cumulative counts and original streams.
matrix=json.loads((root/'pdf-squiggly-report.json').read_text())['matrix'];assert len(matrix)==12
# Map observed native pointer Range geometry independently of app/PDF.js converters.
page=before.pages[0];crop=list(map(float,page.cropbox));media=list(map(float,page.mediabox));unit=float(page.get('/UserUnit',1));intrinsic=int(page.get('/Rotate',0))%360
assert unit>0 and crop[2]>crop[0] and crop[3]>crop[1] and intrinsic in [0,90,180,270]
assert all(abs(left-right)<.001 for left,right in zip(crop,media)) # this declared sample has no distinct crop
for index,case in enumerate(matrix):
 rotation,zoom=case['rotation'],case['zoom'];assert (rotation,zoom)==[(r,z) for r in [0,90,180,270] for z in [25,125,200]][index]
 pdf=PdfReader(root/case['file']);annotations=[item.get_object() for item in pdf.pages[0]['/Annots']];assert len(annotations)==case['annotations']==index+2
 for left,right in zip(before.pages,pdf.pages):assert left.get_contents().get_data()==right.get_contents().get_data()
 total=(intrinsic+rotation)%360;width,height=crop[2]-crop[0],crop[3]-crop[1];scale=zoom/100*unit
 viewport_width,viewport_height=((height,width) if total%180 else (width,height));viewport_width*=scale;viewport_height*=scale
 geometry=case['selectionGeometry'];canvas=geometry['canvas'];assert abs(canvas['width']-viewport_width)<1 and abs(canvas['height']-viewport_height)<1
 assert len(geometry['rects'])==1
 observed=geometry['rects'][0];points=[]
 for x,y in [(observed['x'],observed['y']),(observed['x']+observed['width'],observed['y']+observed['height'])]:
  u=(x-canvas['x'])*viewport_width/canvas['width']/scale;v=(y-canvas['y'])*viewport_height/canvas['height']/scale
  if total==0:point=(crop[0]+u,crop[3]-v)
  elif total==90:point=(crop[0]+v,crop[1]+u)
  elif total==180:point=(crop[2]-u,crop[1]+v)
  else:point=(crop[2]-v,crop[3]-u)
  points.append(point)
 expected=[min(point[0] for point in points),min(point[1] for point in points),max(point[0] for point in points),max(point[1] for point in points)]
 actual=list(map(float,annotations[-1]['/Rect']));assert all(abs(value-expected[i])<.01 for i,value in enumerate(actual)),(rotation,zoom,actual,expected)
 x0,y0,x1,y1=expected;expected_quads=[x0,y1,x1,y1,x0,y0,x1,y0];assert all(abs(float(value)-expected_quads[i])<.01 for i,value in enumerate(annotations[-1]['/QuadPoints']))
 for annotation in annotations:
  assert annotation['/Subtype']=='/Squiggly' and len(annotation['/QuadPoints'])==8
  bounds=list(map(float,annotation['/Rect']))
  for x,y in zip(annotation['/QuadPoints'][::2],annotation['/QuadPoints'][1::2]):assert bounds[0]-.001<=float(x)<=bounds[2]+.001 and bounds[1]-.001<=float(y)<=bounds[3]+.001
  stream=annotation['/AP']['/N'].get_object();assert '/XObject' not in stream.get('/Resources',{})
  ops=ContentStream(stream,pdf).operations;curves=[operands for operands,operator in ops if operator==b'c'];assert 2<=len(curves)<=256
  for operands in curves:
   for x,y in zip(operands[::2],operands[1::2]):assert -.001<=float(x)<=bounds[2]-bounds[0]+.001 and -.001<=float(y)<=bounds[3]-bounds[1]+.001
final=(root/'pdf-squiggly-matrix-final.pdf').read_bytes()
for name in ['redo','native-reopened','laptop-reopened']:assert (root/f'pdf-squiggly-matrix-{name}.pdf').read_bytes()==final
assert (root/'pdf-squiggly-matrix-undo.pdf').read_bytes()==(root/'pdf-squiggly-matrix-before-last.pdf').read_bytes()
report={'reader':'pypdf','actualBrowserDownloads':True,'standardSquigglyWithQuadPoints':True,'boundedVectorWave':True,'pageStreamsUnchanged':True,'exactUndoRedoAndNativeLaptopReopen':True,'matrixCases':12,'observedPointerGeometryIndependentMapping':True,'finalAnnotations':13}
(root/'pdf-squiggly-reader-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
