"""Read genuine browser-downloaded PowerPoint with an independent Office reader."""
import json
from pathlib import Path
from zipfile import ZipFile
from pptx import Presentation
root = Path(__file__).resolve().parent.parent / 'work/browser'
for stem in ['slides-edited', 'slides-blank', 'slides-rich', 'slides-align', 'slides-shapes']:
    source = json.loads((root / (stem + '.adigun.json')).read_text())['document']
    file = root / (stem + '.pptx')
    with ZipFile(file) as package:
        assert package.testzip() is None
        assert 'ppt/presentation.xml' in package.namelist()
    deck = Presentation(file)
    assert len(deck.slides) == len(source['slides'])
    assert abs(deck.slide_width / deck.slide_height - 16 / 9) < 0.0001
    for slide, expected in zip(deck.slides, source['slides']):
        title_shape = next(shape for shape in slide.shapes if shape.name == 'Adigun title')
        body_shape = next(shape for shape in slide.shapes if shape.name == 'Adigun content')
        assert title_shape.has_text_frame and title_shape.text.replace('\v', '\n') == expected['title']
        assert body_shape.has_text_frame and body_shape.text.replace('\v', '\n') == expected['subtitle']
        assert slide.notes_slide.notes_text_frame.text.strip() == expected['notes'].strip()
        assert not any(shape.shape_type == 13 for shape in slide.shapes), 'Text must be editable text shapes, not a screenshot.'
    if stem == 'slides-rich':
        heading = list(deck.slides[0].shapes[2].text_frame.paragraphs[0].runs)
        assert heading[0].text == 'Rich' and heading[0].font.bold is not True
        assert heading[1].text == ' formatting' and heading[1].font.bold is True
        run = next(run for slide in deck.slides for shape in slide.shapes if shape.has_text_frame for paragraph in shape.text_frame.paragraphs for run in paragraph.runs if run.text == 'Format me')
        assert run.font.bold and run.font.italic and run.font.underline
        assert run.font.name == 'Arial' and run.font.size.pt == 24
        assert str(run.font.color.rgb) == '123456'
        assert 'FFFF00' in run._r.xml.upper()
        plain = next(run for slide in deck.slides for shape in slide.shapes if shape.has_text_frame for paragraph in shape.text_frame.paragraphs for run in paragraph.runs if run.text == ' and keep this plain')
        assert plain.font.bold is not True
        assert plain.font.name == 'Calibri' and plain.font.size.pt == 20
        assert plain.font.italic is not True and plain.font.underline is not True
    for slide in deck.slides:
        for shape in slide.shapes:
            if shape.has_text_frame:
                for paragraph in shape.text_frame.paragraphs:
                    properties = paragraph._p.findall('{http://schemas.openxmlformats.org/drawingml/2006/main}pPr')
                    assert len(properties) <= 1
                    if properties:
                        assert paragraph._p[0] is properties[0]
    if stem == 'slides-align':
        from pptx.enum.text import PP_ALIGN
        paragraphs = list(deck.slides[0].shapes[3].text_frame.paragraphs)
        assert len(paragraphs) == 5
        assert [p.alignment for p in paragraphs] == [PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.RIGHT, PP_ALIGN.JUSTIFY, PP_ALIGN.LEFT]
        assert paragraphs[2].text == 'Right\vSoft line'
        assert deck.slides[0].shapes[2].text_frame.paragraphs[0].alignment == PP_ALIGN.CENTER
    if stem == 'slides-shapes':
        expected = source['slides'][0]['shapes']
        actual = {shape.name.removeprefix('Adigun shape '): shape for shape in deck.slides[0].shapes if shape.name.startswith('Adigun shape ')}
        assert len(actual) == len(expected) == 6
        for item in expected:
            shape = actual[item['id']]
            if item['type'] in ['line','arrow']:
                assert shape._element.find('.//{http://schemas.openxmlformats.org/drawingml/2006/main}prstGeom').get('prst') == 'line'
            else:
                from pptx.enum.shapes import MSO_AUTO_SHAPE_TYPE
                assert shape.auto_shape_type == {'rectangle':MSO_AUTO_SHAPE_TYPE.RECTANGLE,'oval':MSO_AUTO_SHAPE_TYPE.OVAL,'roundedRectangle':MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE}[item['type']]
            for observed, fraction, extent in [(shape.left,item['x'],deck.slide_width),(shape.top,item['y'],deck.slide_height),(shape.width,item['width'],deck.slide_width),(shape.height,item['height'],deck.slide_height)]:
                assert abs(observed - fraction * extent) < 3
            assert abs(shape.line.width.pt - item['lineWidth']) < .01
            assert str(shape.line.color.rgb).lower() == item['stroke'][1:].lower()
            if item['type'] not in ['line','arrow']:
                assert str(shape.fill.fore_color.rgb).lower() == item['fill'][1:].lower()
            if item['type'] == 'arrow':
                assert 'tailEnd type="triangle"' in shape._element.xml
        names = [shape.name for shape in deck.slides[0].shapes]
        for item in expected:
            index = names.index('Adigun shape ' + item['id'])
            assert index < names.index('Adigun title') if item['layer'] == 'back' else index > names.index('Adigun content')
    roundtrip = root / (stem + '-reader-roundtrip.pptx')
    deck.save(roundtrip)
    again = Presentation(roundtrip)
    assert [next(shape for shape in s.shapes if shape.name == 'Adigun title').text.replace('\v', '\n') for s in again.slides] == [s['title'] for s in source['slides']]
    assert [next(shape for shape in s.shapes if shape.name == 'Adigun content').text.replace('\v', '\n') for s in again.slides] == [s['subtitle'] for s in source['slides']]
print('PASS: independent python-pptx validates edited, empty, mixed-format and paragraph-aligned browser-downloaded decks, editable text/order/notes, vector shapes/styling/layers, geometry and reader save/reopen.')
