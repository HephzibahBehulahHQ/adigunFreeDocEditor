"""Independent reader candidate after browser-pdf-find.mjs writes actual PDFs."""
from pathlib import Path
import hashlib,json
from pypdf import PdfReader
root=Path(__file__).parent.parent/'work'/'browser'
a=(root/'pdf-find-original.pdf').read_bytes();b=(root/'pdf-find-after.pdf').read_bytes()
assert a==b
original=PdfReader(root/'pdf-find-original.pdf');after=PdfReader(root/'pdf-find-after.pdf')
assert len(original.pages)==len(after.pages)==3
for left,right in zip(original.pages,after.pages):
 assert left.extract_text()==right.extract_text()
 assert left.get_contents().get_data()==right.get_contents().get_data()
 assert left.get('/Annots',[])==right.get('/Annots',[])
report={'reader':'pypdf','byteIdentity':True,'sha256':hashlib.sha256(a).hexdigest(),'pages':3,'textStreamsAnnotationsUnchanged':True}
(root/'pdf-find-reader-report.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
