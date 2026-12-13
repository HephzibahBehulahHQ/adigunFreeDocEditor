"""Inspect genuine typed IF exports. This reader does not calculate or invent Excel caches."""
from pathlib import Path
import argparse
import base64
import json
import openpyxl

parser = argparse.ArgumentParser()
parser.add_argument('--artifacts', type=Path, default=Path(__file__).resolve().parent.parent / 'work' / 'sheets-typed-if')
args = parser.parse_args()
formulas = openpyxl.load_workbook(args.artifacts / 'edited.xlsx', data_only=False)
values = openpyxl.load_workbook(args.artifacts / 'edited.xlsx', data_only=True)
assert formulas.sheetnames == ['Ledger', 'Second Sheet']
assert formulas['Ledger']['A4'].value == 0
expected = {
    'E1': '=IF(A4>1,"00123","00000")',
    'E2': '=IF(A4>1,TRUE,FALSE)',
    'E3': '=IF(A4>1,1/0,5)',
    'E4': '=UNSUPPORTED_FN(A4)',
    'E5': '=IF(A4>=2,A4*10,0)',
    'E6': '=IF(FALSE,E6,"safe")',
    'E7': '=SUM(E1:E2)',
    'E8': '=IF(TRUE,"2",0)',
    'E9': '=SUM(E8:E8)',
    'E10': '=IF(TRUE,"",1)',
}
for key, formula in expected.items():
    assert formulas['Ledger'][key].value == formula
    assert formulas['Ledger'][key].data_type == 'f'
    assert values['Ledger'][key].value is None, 'Uncached results must not be fabricated'
assert formulas['Second Sheet']['E1'].value == '=IF(Ledger!A4>1,"approved","hold")'
assert values['Second Sheet']['E1'].value is None
assert formulas['Ledger']['A1'].value == '00123'
assert formulas['Ledger']['A1'].data_type == 's'
assert formulas['Ledger']['A6'].value is True
assert formulas['Ledger']['A7'].value == '=SUM(A4:A5)'
assert formulas['Ledger']['A7'].data_type == 's'
assert formulas['Ledger']['C2'].number_format == 'yyyy-mm-dd'
assert formulas['Ledger']['C3'].number_format == '00000.00'
assert formulas.calculation.fullCalcOnLoad is True
assert formulas.calculation.forceFullCalc is True
payload = json.loads((args.artifacts / 'edited.adigun.json').read_text())
doc = payload.get('document', payload)
workbook = doc['workbook']
assert workbook['worksheets'][0]['cells']['A4'] == '0'
assert workbook['worksheets'][0]['cellTypes']['A4'] == 'number'
for key, formula in expected.items():
    assert workbook['worksheets'][0]['cells'][key] == formula
    assert workbook['worksheets'][0]['cellTypes'][key] == 'formula'
assert all(not sheet['formulaCaches'] for sheet in workbook['worksheets'])
source = doc['xlsxSource']
original = (Path(__file__).resolve().parent / 'fixtures' / 'independent-if-workbook.xlsx').read_bytes()
assert source['format'] == 'xlsx-base64-v1'
assert source['byteLength'] == len(original)
assert base64.b64decode(source['data'], validate=True) == original
print(json.dumps({'reader': 'openpyxl', 'formulasAndLiteralTypesRetained': True,
                  'formatCodesRetained': True, 'originalSourceRetained': True,
                  'uncachedResultsNotFabricated': True}))
