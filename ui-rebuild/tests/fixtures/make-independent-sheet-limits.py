"""Independent row-boundary controls; no application writer is used."""
from pathlib import Path
from openpyxl import Workbook
root=Path(__file__).resolve().parent
for count in [100,101,1000]:
 book=Workbook();sheet=book.active;sheet.title='Ledger';sheet.append(['Account','Amount'])
 for row in range(2,count+1):sheet.append([f'Account {row:04}',row])
 book.save(root/f'independent-sheet-limit-{count}.xlsx')
