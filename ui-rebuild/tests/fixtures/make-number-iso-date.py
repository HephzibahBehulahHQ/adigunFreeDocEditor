"""Author an OOXML explicit-date variant while retaining original formula caches.

Using ZIP directly avoids openpyxl rewriting the cached <v> values. The only
semantic change is C2's standard t="d" literal and its ISO8601 value.
"""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
root=Path(__file__).resolve().parent
with ZipFile(root/'independent-format-cache.xlsx') as source,ZipFile(root/'independent-number-iso-date.xlsx','w',ZIP_DEFLATED) as target:
 for item in source.infolist():
  data=source.read(item.filename)
  if item.filename=='xl/worksheets/sheet1.xml':
   old=b'<c r="C2" s="2"><v>45293</v></c>'
   assert data.count(old)==1
   data=data.replace(old,b'<c r="C2" s="2" t="d"><v>2024-01-02T00:00:00</v></c>')
  target.writestr(item,data)
