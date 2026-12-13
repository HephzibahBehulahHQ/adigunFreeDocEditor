"""Independent inspection of actual downloaded native/XLSX border records."""
from pathlib import Path
import argparse,json
from openpyxl import load_workbook
p=argparse.ArgumentParser();p.add_argument('--artifacts',type=Path,default=Path(__file__).resolve().parents[1]/'work/browser/sheets-borders');args=p.parse_args();root=args.artifacts
def doc(name):return json.loads((root/name).read_text())['document']
before=doc('before.adigun.json');after=doc('formatted.adigun.json');clear=doc('clear.adigun.json');assert before['xlsxSource']==after['xlsxSource']==clear['xlsxSource'];assert doc('clear-undo.adigun.json')['workbook']==after['workbook'];assert doc('clear-redo.adigun.json')['workbook']==clear['workbook'];assert doc('native-undo.adigun.json').get('cellFormats',{})==doc('native-before.adigun.json').get('cellFormats',{})
selected={'A1','B1','A2','B2'}
books={name:load_workbook(root/(name+'.xlsx'),data_only=False) for name in ['before','formatted','clear']};caches={name:load_workbook(root/(name+'.xlsx'),data_only=True) for name in books}
for name,book in books.items():
 for index,sheet in enumerate(book):
  for row in sheet:
   for cell in row:
    original=books['before'][sheet.title][cell.coordinate];assert (cell.value,cell.data_type)==(original.value,original.data_type),(name,sheet.title,cell.coordinate,'raw kind')
    assert (caches[name][sheet.title][cell.coordinate].value,caches[name][sheet.title][cell.coordinate].data_type)==(caches['before'][sheet.title][cell.coordinate].value,caches['before'][sheet.title][cell.coordinate].data_type),(name,cell.coordinate,'cache')
    mask=15 if name=='formatted' and index==0 and cell.coordinate in selected else 0 if name=='clear' and index==0 and cell.coordinate in selected else before['workbook']['worksheets'][index]['cellFormats'].get(cell.coordinate,{}).get('borderSides',0)
    for side,bit in [('top',1),('right',2),('bottom',4),('left',8)]:
     edge=getattr(cell.border,side)
     if mask&bit:assert edge.style=='thin' and edge.color.type=='rgb' and edge.color.rgb=='FF000000',(name,cell.coordinate,side)
     else:assert edge is None or edge.style is None,(name,cell.coordinate,side,'unexpected edge')
print('PASS independent actual native/XLSX cardinal borders, clear/Undo, raw kinds, caches and source retention')
