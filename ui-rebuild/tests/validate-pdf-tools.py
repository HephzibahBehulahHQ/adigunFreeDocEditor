"""Independent checks of the files actually downloaded by the PDF Tools UI."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from pypdf import PdfReader
work = Path(__file__).resolve().parents[1] / 'work'
texts = [page.extract_text() for page in PdfReader(work / 'pdf' / 'source.pdf', strict=True).pages]
merged = PdfReader(work / 'browser' / 'pdf-tools-merged.pdf', strict=True)
assert [page.extract_text() for page in merged.pages] == texts
assert [item.title for item in merged.outline] == ['First_Sample.pdf', 'Second_Sample.pdf']
assert [merged.get_destination_page_number(item) for item in merged.outline] == [0, 2]
extracted = PdfReader(work / 'browser' / 'pdf-tools-extracted.pdf', strict=True)
assert [page.extract_text() for page in extracted.pages] == [texts[0], texts[2]]
for filename, expected in [('pdf-tools-editor-split.zip', [[texts[0]], [texts[2]]]), ('pdf-tools-split.zip', [texts[:2], texts[2:]])]:
    with ZipFile(work / 'browser' / filename) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist()) == len(expected)
        for name, pages in zip(archive.namelist(), expected):
            assert name.endswith('.pdf')
            parsed = PdfReader(BytesIO(archive.read(name)), strict=True)
            assert [page.extract_text() for page in parsed.pages] == pages
bookmarked = PdfReader(work / 'pdf' / 'bookmarked.pdf', strict=True)
assert [item.title for item in bookmarked.outline] == ['First PDF', 'Zweiter Teil Ü']
assert [bookmarked.get_destination_page_number(item) for item in bookmarked.outline] == [0, 2]
print('PASS: independent pypdf verifies browser merge bookmarks, selected page order, editor-source split ZIPs and Unicode bookmark destinations.')
