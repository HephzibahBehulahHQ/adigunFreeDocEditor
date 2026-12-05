"""Independent standard-library check of actual browser native/CSV exports."""
from pathlib import Path
import csv
import json
import re

folder = Path(__file__).resolve().parents[1] / 'work' / 'browser'
payload = json.loads((folder / 'sheets-format-final.adigun.json').read_text())
assert payload['format'] == 'adigun-native-preview' and payload['version'] == 1
document = payload['document']
assert document['kind'] == 'sheets'
assert document['cells']['G2'] == '1234.5'
assert document['cells']['G3'] == '0.125'
assert document['cells']['H5'] == '=G2*2'
assert document['cellFormats']['G2']['numberFormat'] == 'Currency'
assert document['cellFormats']['G3']['numberFormat'] == 'Percentage'
assert document['cellFormats']['A1']['bold'] is False
for key in ['H2', 'I2', 'H3', 'I3']:
    value = document['cellFormats'][key]
    assert value == dict(bold=True, italic=True, underline=True, fontFamily='Arial',
                         fontSize=18, color='#123456', fill='#FFF2CC', align='right')
for key in document['cellFormats']:
    assert re.fullmatch(r'[A-Z](?:[1-9]\d?|100)', key)
with (folder / 'sheets-format-raw.csv').open(newline='', encoding='utf-8-sig') as source:
    rows = list(csv.reader(source))
for key, value in document['cells'].items():
    row = int(key[1:]) - 1
    column = ord(key[0]) - ord('A')
    assert rows[row][column] == value, key
assert rows[1][6] == '1234.5' and rows[4][7] == '=G2*2'
print('PASS: independent JSON/CSV readers preserve real format metadata and exact raw numeric/formula values; no XLSX interoperability is claimed.')
