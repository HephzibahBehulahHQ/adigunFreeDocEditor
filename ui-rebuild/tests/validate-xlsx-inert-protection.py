"""Read actual inert-metadata browser XLSX/native outputs; no unlocking or computed caches."""
from pathlib import Path
import base64
import json
import zipfile
import xml.etree.ElementTree as ET
import openpyxl

base = Path(__file__).resolve().parent
root = base.parent / 'work' / 'browser' / 'xlsx-inert-protection'
fixture = base / 'fixtures' / 'independent-inert-protection.xlsx'
ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
def marker(path):
    with zipfile.ZipFile(path) as package:
        return ET.fromstring(package.read('xl/workbook.xml')).find('s:workbookProtection', ns)
def native(name):
    return json.loads((root / name).read_text())['document']
def semantic(cell):
    if cell.data_type in ('s', 'inlineStr'):
        return ('string', cell.value if cell.value is not None else '')
    return (cell.data_type, cell.value)

original_marker = marker(fixture)
assert original_marker is not None and not original_marker.attrib and len(original_marker) == 0
assert (root / 'original-empty.xlsx').read_bytes() == fixture.read_bytes()
assert marker(root / 'normalized-empty.xlsx') is None
assert marker(root / 'edited.xlsx') is None
original = openpyxl.load_workbook(fixture, data_only=False)
edited = openpyxl.load_workbook(root / 'edited.xlsx', data_only=False)
values = openpyxl.load_workbook(root / 'edited.xlsx', data_only=True)
assert edited.sheetnames == original.sheetnames
for old, new in zip(original.worksheets, edited.worksheets):
    assert old.sheet_state == new.sheet_state
    for row in old:
        for cell in row:
            current = new[cell.coordinate]
            if old.title == 'Ledger' and cell.coordinate == 'A4':
                assert current.value == 3 and current.data_type == 'n'
            else:
                assert semantic(current) == semantic(cell)
            assert current.number_format == cell.number_format
            if cell.data_type == 'f':
                assert values[new.title][cell.coordinate].value is None
for field in ['lockStructure', 'lockWindows', 'lockRevision', 'workbookPassword', 'revisionsPassword', 'workbookHashValue', 'revisionsHashValue']:
    assert getattr(original.security, field, None) in (None, False)
    assert getattr(edited.security, field, None) in (None, False)
accepted = native('accepted-empty.adigun.json')
changed = native('edited.adigun.json')
undone = native('undo.adigun.json')
redone = native('redo.adigun.json')
assert base64.b64decode(accepted['xlsxSource']['data'], validate=True) == fixture.read_bytes()
assert changed['xlsxSource'] == accepted['xlsxSource'] == undone['xlsxSource']
assert undone['workbook'] == accepted['workbook']
assert redone['workbook'] == changed['workbook']
assert changed['workbook']['worksheets'][0]['cellTypes']['A2'] == 'string'
assert changed['workbook']['worksheets'][0]['cellTypes']['A3'] == 'boolean'
assert all(not sheet['formulaCaches'] for sheet in changed['workbook']['worksheets'])
false_input = (root / 'false-input.xlsx').read_bytes()
assert (root / 'original-false.xlsx').read_bytes() == false_input
false_marker = marker(root / 'false-input.xlsx')
assert false_marker is not None and false_marker.attrib == {'lockStructure': 'false', 'lockWindows': '0', 'lockRevision': 'false'}
accepted_false = native('accepted-false.adigun.json')
assert base64.b64decode(accepted_false['xlsxSource']['data'], validate=True) == false_input
assert accepted_false['workbook'] == accepted['workbook']
print(json.dumps({'reader': 'openpyxl', 'emptyAndFalseMarkersInert': True,
                  'valuesTypesFormulasRetained': True, 'originalSourceExact': True,
                  'historyNativeExact': True, 'noProtectionOrCachesInvented': True}))
