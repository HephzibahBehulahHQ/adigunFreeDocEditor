"""Independent PDF sticky-note reader for creation, editing, removal and actual laptop PDF saving."""
from pathlib import Path
import json
from pypdf import PdfReader
root=Path(__file__).parent.parent/'work'/'browser'
contents='Check PE continuity — Prüfbericht ✓'
original=PdfReader(root/'pdf-sticky-note.pdf');reopened=PdfReader(root/'pdf-sticky-note-reopened.pdf');undo=PdfReader(root/'pdf-sticky-note-undo.pdf')
assert len(original.pages)==len(reopened.pages)==len(undo.pages)==3
assert not undo.pages[0].get('/Annots',[])
for pdf in [original,reopened]:
 assert pdf.pages[0].get_contents().get_data()==undo.pages[0].get_contents().get_data()
 annotations=pdf.pages[0]['/Annots'];assert len(annotations)==1
 note=annotations[0].get_object();assert note['/Subtype']=='/Text' and note['/Name']=='/Note'
 assert note['/Contents']==contents and note['/NM'].startswith('Adigun-')
 assert note['/Open'].value is False
 appearance=note['/AP']['/N'].get_object();assert appearance['/Subtype']=='/Form' and b' re f' in appearance.get_data()
 rect=[float(value) for value in note['/Rect']];assert abs(rect[2]-rect[0]-20)<.001 and abs(rect[3]-rect[1]-20)<.001
updated='Verified PE continuity — geprüft ✓'
for name in ['pdf-sticky-note-edited.pdf','pdf-sticky-note-edited-reopened.pdf','pdf-sticky-note-laptop.pdf','pdf-sticky-note-laptop-reopened.pdf']:
 pdf=PdfReader(root/name);note=pdf.pages[0]['/Annots'][0].get_object();prior=original.pages[0]['/Annots'][0].get_object()
 assert note['/Contents']==updated and note['/NM']==prior['/NM']
 assert note['/Rect']==prior['/Rect'] and note['/AP']['/N'].get_object().get_data()==prior['/AP']['/N'].get_object().get_data()
 assert pdf.pages[0].get_contents().get_data()==undo.pages[0].get_contents().get_data()
removed=PdfReader(root/'pdf-sticky-note-deleted.pdf');assert not removed.pages[0].get('/Annots',[])
assert (root/'pdf-sticky-note-before-noop.pdf').read_bytes()==(root/'pdf-sticky-note-after-noop.pdf').read_bytes()
assert (root/'pdf-sticky-note-after-draft.pdf').read_bytes()==(root/'pdf-sticky-note-edited.pdf').read_bytes()
report={'reader':'pypdf','standardPdfTextAnnotation':True,'unicodeContentsPreserved':True,'vectorAppearance':True,'nativeReopen':True,'undo':True,'existingNoteEdit':True,'existingNoteRemoval':True,'editedNativeReopen':True,'laptopPdfSaveAndReopen':True,'unchangedNoteExactBinaryNoOp':True,'draftKeptUnderlyingPdfUnchanged':True,'originalPageContentUnchanged':True,'scope':'Standard sticky-note placement/readback/edit/removal. Movement remains outside this increment. Annotation removal is not secure redaction or private-data erasure.'}
(root/'pdf-sticky-note-reader-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
