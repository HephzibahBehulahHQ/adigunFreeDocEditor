"""Inspect actual Alignment/Font/Fill XLSX and native downloads independently."""
from pathlib import Path
from copy import copy
import json
import re
import openpyxl

base = Path(__file__).resolve().parent
root = base.parent / 'work' / 'browser' / 'sheets-alignment-settings'
original = openpyxl.load_workbook(base / 'fixtures' / 'independent-format-cache.xlsx', data_only=False)
baseline = openpyxl.load_workbook(root / 'before.xlsx', data_only=False)
formatted = openpyxl.load_workbook(root / 'formatted.xlsx', data_only=False)
cached = openpyxl.load_workbook(root / 'formatted.xlsx', data_only=True)
selected = {'A1', 'B1', 'A2', 'B2'}
def semantic_value(cell):
    if cell.data_type == 's' and isinstance(cell.value, str):
        return re.sub(r'_x005F_(?=x[0-9a-fA-F]{4}_)', '_', cell.value)
    return cell.value

assert formatted.sheetnames == original.sheetnames
for old, new in zip(original.worksheets, formatted.worksheets):
    assert old.sheet_state == new.sheet_state
    for row in old:
        for cell in row:
            current = new[cell.coordinate]
            assert (semantic_value(current), current.data_type, current.number_format) == (semantic_value(cell), cell.data_type, cell.number_format)
    assert cached[new.title]['D10'].value == 1
for key in selected:
    cell = formatted['Ledger'][key]
    assert cell.alignment.horizontal == 'center'
    assert cell.alignment.indent == 0
    assert cell.font.name == 'Georgia'
    expected_font = copy(baseline['Ledger'][key].font)
    expected_font.name = 'Georgia'
    assert copy(cell.font) == expected_font
    expected_alignment = copy(baseline['Ledger'][key].alignment)
    expected_alignment.horizontal = 'center'
    assert copy(cell.alignment) == expected_alignment
    assert cell.fill.patternType == 'solid' and cell.fill.fgColor.rgb[-6:] == 'ABCDEF'
for old, new in zip(baseline.worksheets, formatted.worksheets):
    for row in old:
        for cell in row:
            if new.title == 'Ledger' and cell.coordinate in selected:
                continue
            current = new[cell.coordinate]
            assert copy(current.font) == copy(cell.font)
            assert copy(current.fill) == copy(cell.fill)
            assert copy(current.alignment) == copy(cell.alignment)
before = json.loads((root / 'before.adigun.json').read_text())['document']
changed = json.loads((root / 'formatted.adigun.json').read_text())['document']
undone = json.loads((root / 'undo.adigun.json').read_text())['document']
redone = json.loads((root / 'redo.adigun.json').read_text())['document']
assert changed['cells'] == before['cells']
assert changed['xlsxSource'] == before['xlsxSource'] == undone['xlsxSource']
assert undone['workbook'] == before['workbook']
assert redone['workbook'] == changed['workbook']
for key in selected:
    assert changed['cellFormats'][key]['align'] == 'center'
for current, old in zip(changed['workbook']['worksheets'], before['workbook']['worksheets']):
    for field in ['cells', 'cellTypes', 'formatCodes', 'formulaCaches']:
        assert current.get(field) == old.get(field)
print(json.dumps({'reader': 'openpyxl', 'horizontalAlignment': True,
                  'atomicFontFill': True, 'valuesTypesCodesCachesSourcePreserved': True,
                  'otherCellStylesPreserved': True, 'undoRedoWorkbookExact': True}))
