"""Independent reader of a browser-opened, edited and downloaded workbook."""
from pathlib import Path
import json
from zipfile import ZipFile
import openpyxl
root=Path(__file__).parent.parent/'work/browser/xlsx-open'
book=openpyxl.load_workbook(root/'edited.xlsx',data_only=False)
assert book.sheetnames==['Ledger','Second Sheet']
assert book['Ledger']['A1'].value=='00123' and book['Ledger']['A1'].data_type=='s'
assert book['Ledger']['A2'].value=='123' and book['Ledger']['A2'].data_type=='s'
assert book['Ledger']['A4'].value==4 and book['Ledger']['A4'].data_type=='n'
assert book['Ledger']['B1'].value=='=SUM(A1:A5)'
assert book['Ledger']['B4'].value=="='Second Sheet'!A1+1"
assert book['Second Sheet']['A1'].value==10
assert book['Ledger']['C1'].font.bold and book['Ledger']['C1'].fill.fgColor.rgb=='FFABCDEF'
cached=openpyxl.load_workbook(root/'edited.xlsx',data_only=True)
assert cached['Ledger']['B1'].value is None,'Invalidated cached formula results must not be invented'
source=json.loads((root/'edited.adigun.json').read_text())['document']
assert source['workbook']['worksheets'][0]['cellTypes']['A2']=='string'
assert (root/'original.xlsx').read_bytes()==(Path(__file__).parent/'fixtures/independent-typed-workbook.xlsx').read_bytes()
with ZipFile(root/'edited.xlsx') as package:assert package.testzip() is None
print('Independent openpyxl validates edited workbook tabs, literal types, formulas, styles and invalidated caches')
