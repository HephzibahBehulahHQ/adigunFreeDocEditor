import test from 'node:test';
import assert from 'node:assert/strict';
import {slideShowSetupGroups,slideShowTypes,slideShowAdvanceChoices,slideShowSetupReferenceGaps} from './slides-show-setup-reference.ts';
test('show settings preserve the inspected source group order and only confirmed choices',()=>{
 assert.deepEqual(slideShowSetupGroups,['Show type','Show slides','Show options','Advance slides','Multiple monitors']);
 assert.deepEqual(slideShowTypes,['Presented by a speaker (Full screen)','Browsed at a kiosk (Full screen)']);
 assert.deepEqual(slideShowAdvanceChoices,['Manually','Using timings, if present']);
 assert.ok(slideShowSetupReferenceGaps.some(gap=>gap.includes('monitor inventory')));
 assert.ok(slideShowSetupReferenceGaps.some(gap=>gap.includes('custom shows')));
});
