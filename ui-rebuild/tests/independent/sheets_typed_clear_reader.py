"""Independent openpyxl verification of actual browser-generated XLSX downloads.
Run browser-sheets-typed-clear.mjs first; openpyxl is an external verification tool.
"""
from pathlib import Path
import datetime
import openpyxl
folder = Path(__file__).resolve().parents[2] / 'work/browser/sheets-typed-clear'
formats = openpyxl.load_workbook(folder / 'formats-cleared.xlsx')
assert formats.sheetnames == ['Ledger', 'Second Sheet']
assert formats['Ledger']['C2'].value == 45293
assert formats['Ledger']['C2'].number_format == 'General'
assert formats['Ledger']['C3'].number_format == '00000.00'
cleared = openpyxl.load_workbook(folder / 'all-cleared.xlsx')
for key in ['A1', 'A2', 'B1', 'C1', 'C2', 'C3']:
    assert cleared['Ledger'][key].value in ('', None)
    assert cleared['Ledger'][key].number_format == 'General'
    assert not cleared['Ledger'][key].font.bold
assert cleared['Ledger']['A4'].value == 2
assert cleared['Second Sheet']['A1'].value == 7
restored = openpyxl.load_workbook(folder / 'all-restored.xlsx')
assert restored['Ledger']['A1'].value == '00123'
assert restored['Ledger']['A1'].data_type == 's'
assert restored['Ledger']['B1'].value == '=SUM(A1:A5)'
assert restored['Ledger']['C1'].font.bold
assert restored['Ledger']['C1'].fill.fgColor.rgb.endswith('ABCDEF')
assert restored['Ledger']['C2'].value == datetime.datetime(2024, 1, 2)
assert restored['Ledger']['C2'].number_format == 'yyyy-mm-dd'
assert restored['Ledger']['C3'].number_format == '00000.00'
restored.save(folder / 'independent-resaved.xlsx')
reopened = openpyxl.load_workbook(folder / 'independent-resaved.xlsx')
assert reopened['Ledger']['A1'].value == '00123'
assert reopened['Ledger']['B1'].value == '=SUM(A1:A5)'
assert reopened['Ledger']['C2'].number_format == 'yyyy-mm-dd'
print('PASS: independent XLSX clear formats/all/undo export, worksheet/type/style/date preservation and resave')
