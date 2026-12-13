"""Inspect genuine browser PDF exports without using the application's PDF reader."""
from pathlib import Path
import json
from pypdf import PdfReader
from pypdf.generic import IndirectObject, DictionaryObject, ArrayObject

root = Path(__file__).resolve().parent.parent / 'work' / 'browser' / 'pdf-move'
before = PdfReader(root / 'pdf-sticky-note.pdf')
moved = PdfReader(root / 'pdf-sticky-note-moved.pdf')

def note(pdf):
    return next(ref.get_object() for ref in pdf.pages[0]['/Annots']
                if ref.get_object().get('/Subtype') == '/Text')

def frozen(value):
    if isinstance(value, IndirectObject):
        return ('reference', value.idnum, value.generation)
    if isinstance(value, DictionaryObject):
        return tuple(sorted((str(key), frozen(item)) for key, item in value.items()))
    if isinstance(value, ArrayObject):
        return tuple(frozen(item) for item in value)
    return value

original_note, moved_note = note(before), note(moved)
assert [float(x) for x in original_note['/Rect']] != [float(x) for x in moved_note['/Rect']]
assert {key: frozen(value) for key, value in original_note.items() if key != '/Rect'} == {
    key: frozen(value) for key, value in moved_note.items() if key != '/Rect'}
old_rect, new_rect = original_note['/Rect'], moved_note['/Rect']
assert abs(float(old_rect[2]-old_rect[0]) - float(new_rect[2]-new_rect[0])) < 1e-6
assert abs(float(old_rect[3]-old_rect[1]) - float(new_rect[3]-new_rect[1])) < 1e-6
assert len(before.pages) == len(moved.pages) == 3
for left, right in zip(before.pages, moved.pages):
    assert left.get_contents().get_data() == right.get_contents().get_data()
assert (root / 'pdf-move-undo.pdf').read_bytes() == (root / 'pdf-sticky-note-laptop-reopened.pdf').read_bytes()
assert (root / 'pdf-move-redo.pdf').read_bytes() == (root / 'pdf-sticky-note-moved.pdf').read_bytes()
for name in ['pdf-move-native-reopened.pdf', 'pdf-move-laptop.pdf', 'pdf-move-laptop-reopened.pdf']:
    assert (root / name).read_bytes() == (root / 'pdf-move-bounded.pdf').read_bytes()
print(json.dumps({'reader': 'pypdf', 'onlyNoteRectangleChanged': True,
                  'pageStreamsPreserved': True, 'historyAndReopenExact': True}))
