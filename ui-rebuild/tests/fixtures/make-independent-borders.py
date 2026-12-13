"""Independently author thin-black OOXML borders; retain genuine typed literals/cache."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from io import BytesIO
from openpyxl import Workbook
from openpyxl.styles import Border,Side
root=Path(__file__).resolve().parent
book=Workbook();sheet=book.active;sheet.title='Ledger';book.create_sheet('Other')
for cell,value in {'A1':'00123','B1':True,'C1':12.5,'D1':'=SUM(C1,2)','E1':'#DIV/0!'}.items():sheet[cell]=value
sheet['C1'].number_format='00000.00';book['Other']['A1']='unselected';book['Other']['B1']='=Ledger!C1+1'
for mask in range(1,16):
 cell=sheet.cell(2,mask,mask);thin=Side(style='thin',color='FF000000')
 cell.border=Border(top=thin if mask&1 else Side(),right=thin if mask&2 else Side(),bottom=thin if mask&4 else Side(),left=thin if mask&8 else Side())
stream=BytesIO();book.save(stream)
with ZipFile(stream) as source,ZipFile(root/'independent-thin-black-borders.xlsx','w',ZIP_DEFLATED) as target:
 for item in source.infolist():
  data=source.read(item.filename)
  if item.filename=='xl/worksheets/sheet1.xml':data=data.replace(b'<f>SUM(C1,2)</f><v></v>',b'<f>SUM(C1,2)</f><v>14.5</v>')
  if item.filename=='xl/worksheets/sheet2.xml':data=data.replace(b'<f>Ledger!C1+1</f><v></v>',b'<f>Ledger!C1+1</f><v>13.5</v>')
  target.writestr(item,data)
