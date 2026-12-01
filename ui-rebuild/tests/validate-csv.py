"""Independent standard-library CSV parsing/writing, not a WPS renderer."""
import csv
from pathlib import Path
source = Path(__file__).parent.parent / 'work' / 'csv-validation.csv'
with source.open(encoding='utf-8', newline='') as stream:
    rows = list(csv.reader(stream, strict=True))
assert rows == [['Name', 'Note', 'Amount', 'Last'], ['Adigun, HQ', 'He said "hello"\r\nSecond line', '00123', ''], ['Ω', 'Edited café €\nAnother line', '=SUM(C2:C2)', ''], ['', '']]
roundtrip = source.with_name('csv-reader-roundtrip.csv')
with roundtrip.open('w', encoding='utf-8', newline='') as stream:
    csv.writer(stream, lineterminator='\r\n').writerows(rows)
with roundtrip.open(encoding='utf-8', newline='') as stream:
    assert list(csv.reader(stream, strict=True)) == rows
print('PASS: independent Python CSV reader/save/reopen preserves quotes, multiline/Unicode text, leading zeroes, raw formula strings and trailing empty fields/records')
