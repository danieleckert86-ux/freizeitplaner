import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lessons,filterLessons,learnSources} from '../lib/kayak-learning.ts';
test('learning catalogue has complete linked lessons and cited primary learning materials',()=>{
 assert.equal(lessons.length,35);const ids=new Set(lessons.map(l=>l.id));assert.equal(ids.size,35);
 for(const l of lessons){assert.equal(l.steps.length,3);assert.ok(l.steps.every(Boolean));for(const id of l.related)assert.ok(ids.has(id),l.id+' -> '+id);for(const id of l.sources)assert.ok(learnSources[id],l.id+' source '+id);}
 assert.ok(lessons.find(l=>l.id==='edge')?.safety);for(const id of ['hole','boof','high-brace'])assert.ok(lessons.find(l=>l.id===id)?.safety);
});
test('search finds alternative stroke names and combines level and local practice filters',()=>{
 assert.deepEqual(filterLessons('strokes','  SCULLING ','all',false,[]).map(l=>l.id),['scull']);
 assert.deepEqual(filterLessons('strokes','Bugruder','2',true,['duffek']).map(l=>l.id),['duffek']);
 assert.equal(filterLessons('strokes','Bugruder','1',true,['duffek']).length,0);
 assert.deepEqual(filterLessons('moves','','3',false,[]).map(l=>l.id),['hole','boof','stern-squirt','bow-ender','bow-stall','stern-stall']);
 assert.deepEqual(filterLessons('moves','','4',false,[]).map(l=>l.id),['boof-angle','wave-diagonal','eddy-link-iv']);
});

test('freestyle and WW IV lessons retain distinct types and safety constraints',()=>{for(const l of lessons.filter(l=>l.level===4||l.discipline==='freestyle')){assert.ok(l.safety);assert.ok(l.sources.length);if(l.discipline==='freestyle')assert.notEqual(l.level,4);}assert.equal(filterLessons('moves','kerzeln','all',false,[]).length,2);});
