"""Independent reader for actual Chromium PDF history/native exports."""
from pathlib import Path
import base64
import json
from pypdf import PdfReader

folder = Path(__file__).resolve().parents[1] / 'work' / 'browser'
initial = PdfReader(folder / 'pdf-history-baseline-restored.pdf')
final = PdfReader(folder / 'pdf-history-final-export.pdf')
assert len(initial.pages) == 3 and len(final.pages) == 4
assert final.pages[1].rotation == 90
assert 'Project overview' in initial.pages[0].extract_text()
assert 'Project overview' in final.pages[0].extract_text()
native = json.loads((folder / 'pdf-history-edited.adigun.json').read_text())
assert base64.b64decode(native['document']['pdfSource']['data']) == (folder / 'pdf-history-final-export.pdf').read_bytes()
assert native['document']['page'] == 4
assert (folder / 'pdf-history-baseline-restored.pdf').read_bytes() != (folder / 'pdf-history-final-export.pdf').read_bytes()
assert len(PdfReader(folder / 'pdf-history-deleted.pdf').pages) == 3
assert (folder / 'pdf-history-delete-undone.pdf').read_bytes() == (folder / 'pdf-history-final-export.pdf').read_bytes()
assert (folder / 'pdf-history-delete-redone.pdf').read_bytes() == (folder / 'pdf-history-deleted.pdf').read_bytes()
print('PASS: independent pypdf validates PDF history exports, deletion restoration, text, rotation and exact native/export byte agreement.')
