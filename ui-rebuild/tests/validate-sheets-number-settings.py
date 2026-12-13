"""Independent actual download inspection; requires browser artifacts, not model exports."""
import argparse,json
from pathlib import Path
from openpyxl import load_workbook
p=argparse.ArgumentParser();p.add_argument('--artifacts',type=Path,default=Path(__file__).resolve().parents[1]/'work/browser/sheets-number-settings');args=p.parse_args();root=args.artifacts
before=json.loads((root/'before.adigun.json').read_text())['document'];after=json.loads((root/'formatted.adigun.json').read_text())['document'];undo=json.loads((root/'undo.adigun.json').read_text())['document']
assert before['xlsxSource']==after['xlsxSource']==undo['xlsxSource'];assert undo['workbook']==before['workbook']
a=load_workbook(root/'before.xlsx',data_only=False);b=load_workbook(root/'formatted.xlsx',data_only=False);ac=load_workbook(root/'before.xlsx',data_only=True);bc=load_workbook(root/'formatted.xlsx',data_only=True)
assert a.sheetnames==b.sheetnames
index=after['workbook']['activeSheet'];name=b.sheetnames[index]
assert b[name]['A1'].number_format=='0.000%';assert b[name]['A1'].font.name=='Georgia'
for old,new in zip(a,b):
 for row in old:
  for cell in row:
   target=new[cell.coordinate];assert (cell.value,cell.data_type)==(target.value,target.data_type),(old.title,cell.coordinate,'raw value/type')
   assert (ac[old.title][cell.coordinate].value,ac[old.title][cell.coordinate].data_type)==(bc[old.title][cell.coordinate].value,bc[old.title][cell.coordinate].data_type),(old.title,cell.coordinate,'cache')
   if old.title!=name or cell.coordinate!='A1':assert cell.number_format==target.number_format,(old.title,cell.coordinate,'unselected number format')
print('PASS independent Number native/XLSX raw types, formulas, caches, source, Undo and selected code')

iso=json.loads((root/'iso-date.adigun.json').read_text())['document'];assert iso['workbook']['worksheets'][0]['cellTypes']['C2']=='date';assert iso['workbook']['worksheets'][0]['cells']['C2']=='2024-01-02T00:00:00'
for address,kind,raw in [('A1','string','00123'),('A6','boolean','TRUE'),('C3','number','12.5')]:
 control=json.loads((root/('control-'+address+'.adigun.json')).read_text())['document'];sheet=control['workbook']['worksheets'][index];assert sheet['cells'][address]==raw;assert sheet['cellTypes'][address]==kind;assert control['xlsxSource']==before['xlsxSource']
