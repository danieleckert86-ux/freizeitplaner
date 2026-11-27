import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lessons} from '../lib/kayak-learning.ts';
import {lessonMedia} from '../lib/kayak-lesson-media.ts';
test('every learning card has an explicit media or missing-source state',()=>{
 assert.deepEqual(Object.keys(lessonMedia).sort(),lessons.map(l=>l.id).sort());
 for(const [id,m] of Object.entries(lessonMedia)){
  if(m.kind==='missing'){assert.ok(m.note,id);assert.equal(m.videoId,undefined);continue;}
  assert.ok(m.author&&m.title,id);assert.equal(new URL(m.url!).protocol,'https:',id);
  if(m.kind==='video')assert.match(m.videoId!,/^[\w-]{11}$/,id);
  else assert.equal(m.videoId,undefined,id);
 }
});
test('sideways draw, turning draw and sculling draw retain distinct teaching videos',()=>{
 assert.equal(new Set(['draw','duffek','scull'].map(id=>lessonMedia[id].videoId)).size,3);
 assert.equal(lessonMedia['eddy-link-iv'].kind,'missing');
});
