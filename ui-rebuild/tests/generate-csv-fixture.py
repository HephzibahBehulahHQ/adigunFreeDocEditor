"""Independent writer fixture; never invokes the application CSV exporter."""
import csv
from pathlib import Path
with (Path(__file__).parent / 'fixtures' / 'independent-sheet.csv').open('w', encoding='utf-8-sig', newline='') as stream:
    csv.writer(stream, lineterminator='\r\n').writerows([
        ['Name', 'Note', 'Amount', 'Last'],
        ['Adigun, HQ', 'He said "hello"\r\nSecond line', '00123', ''],
        ['Ω', 'café €', '=SUM(C2:C2)', ''], ['', ''],
    ])
