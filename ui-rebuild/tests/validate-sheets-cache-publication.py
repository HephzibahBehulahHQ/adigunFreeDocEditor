"""Read actual browser exports independently; formatting must not erase caches."""
import json
from pathlib import Path
from openpyxl import load_workbook

root = Path(__file__).resolve().parent.parent / 'work' / 'browser' / 'sheets-cache-publication'
before = json.loads((root / 'browser-before.json').read_text())['document']
undo = json.loads((root / 'browser-undo.json').read_text())['document']
invalidated = json.loads((root / 'browser-invalidated.json').read_text())['document']
assert undo['workbook'] == before['workbook']
assert undo['xlsxSource'] == before['xlsxSource']
assert all(not sheet['formulaCaches'] for sheet in invalidated['workbook']['worksheets'])
for name, expected in [('browser-undo.xlsx', 1), ('browser-invalidated.xlsx', None)]:
    formulas = load_workbook(root / name, data_only=False)
    values = load_workbook(root / name, data_only=True)
    for sheet in ['Ledger', 'Second Sheet']:
        assert formulas[sheet]['D10'].value == '=IF(A4>1,1,0)'
        assert values[sheet]['D10'].value == expected
    assert formulas['Ledger']['A1'].value == '00123'
    assert formulas['Ledger']['C2'].number_format == 'yyyy-mm-dd'
    assert formulas['Ledger']['C3'].number_format == '00000.00'
print(json.dumps({'reader': 'openpyxl', 'formatUndoNativeExact': True,
                  'bothWorksheetCachesPreserved': True, 'valueEditInvalidatesCaches': True,
                  'stringsAndFormatCodesPreserved': True}))
