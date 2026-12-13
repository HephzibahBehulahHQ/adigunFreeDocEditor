"""Inspect actual browser XLSX downloads independently of the editor writer."""
from pathlib import Path
from copy import copy
import json
import re
import openpyxl

base = Path(__file__).resolve().parent
root = base.parent / 'work' / 'browser' / 'sheets-format-settings'
original = openpyxl.load_workbook(base / 'fixtures' / 'independent-format-cache.xlsx', data_only=False)
baseline = openpyxl.load_workbook(root / 'before.xlsx', data_only=False)
formatted = openpyxl.load_workbook(root / 'formatted.xlsx', data_only=False)
cached = openpyxl.load_workbook(root / 'formatted.xlsx', data_only=True)
# openpyxl decodes escaped underscores in sharedStrings, but leaves them
# encoded in inlineStr cells. The exporter uses inlineStr. Decode only that
# standard escaped-underscore form for independent semantic value comparison;
# formula text is never normalized.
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
for key in ['A1', 'B1', 'A2', 'B2']:
    cell = formatted['Ledger'][key]
    assert cell.font.name == 'Georgia' and cell.font.sz == 18.5 and cell.font.i
    assert cell.font.color.type == 'rgb' and cell.font.color.rgb[-6:] == '123456'
    assert cell.fill.patternType == 'solid' and cell.fill.fgColor.rgb[-6:] == 'ABCDEF'
for old, new in zip(baseline.worksheets, formatted.worksheets):
    for row in old:
        for cell in row:
            if new.title == 'Ledger' and cell.coordinate in ['A1', 'B1', 'A2', 'B2']:
                continue
            current = new[cell.coordinate]
            assert copy(current.font) == copy(cell.font) and copy(current.fill) == copy(cell.fill)
before = json.loads((root / 'before.adigun.json').read_text())['document']
changed = json.loads((root / 'formatted.adigun.json').read_text())['document']
undone = json.loads((root / 'undo.adigun.json').read_text())['document']
assert changed['cells'] == before['cells']
assert changed['xlsxSource'] == before['xlsxSource'] == undone['xlsxSource']
assert undone['workbook'] == before['workbook']
print(json.dumps({'reader':'openpyxl', 'fontFill':True, 'valuesTypesCodesCachesSourcePreserved':True, 'otherCellFontsFillsPreserved':True}))
