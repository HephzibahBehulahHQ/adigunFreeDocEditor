import test from 'node:test';
import assert from 'node:assert/strict';
import {slidesTextContextEntries,slideFontSettingGroups,slideParagraphSettingGroups} from './slides-text-settings-catalog.ts';
test('text context entries only expose verified Font/Paragraph routes for text-bearing targets',()=>{
 assert.deepEqual(slidesTextContextEntries.map(entry=>[entry.label,entry.settingsId]),[['Font','slides.home.font.dialog'],['Paragraph','slides.home.paragraph.dialog']]);
 for(const entry of slidesTextContextEntries){assert.deepEqual(entry.targets,['text-selection','text-box']);assert.match(entry.source,/^https:\/\/help\.wps\.com\//)}
});
test('settings field inventory keeps documented choices, unique IDs and explicit source gaps',()=>{
 const fields=[...slideFontSettingGroups,...slideParagraphSettingGroups].flatMap(group=>group.fields);
 assert.equal(fields.length,23);assert.equal(new Set(fields.map(field=>field.id)).size,fields.length);
 for(const field of fields)assert.match(field.source,/^https:\/\/(help|www)\.wps\.com\//);
 assert.deepEqual(fields.find(field=>field.id==='measure-in')!.options,['Points','Inches','Centimeters','Millimeters','Characters']);
 assert.deepEqual(fields.find(field=>field.id==='special')!.options,['None','First line','Hanging']);
 assert.deepEqual(fields.find(field=>field.id==='font-style')!.options,['Regular','Bold','Italic','Bold Italic']);
 assert.equal(fields.find(field=>field.id==='underline-style')!.disabled,true);
 assert.equal(fields.find(field=>field.id==='underline-style')!.options,undefined);
 assert.ok(fields.find(field=>field.id==='underline-style')!.referenceGap);
});
