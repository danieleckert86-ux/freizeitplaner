import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrailerPlayback} from '../lib/trailer-playback.ts';
test('switching between native and embedded trailers stops the previous owner',()=>{
 const playback=createTrailerPlayback(), video=Symbol(), youtube=Symbol();
 const stopped:string[]=[];
 playback.start(video,()=>stopped.push('video paused'));
 playback.start(youtube,()=>stopped.push('iframe removed'));
 assert.deepEqual(stopped,['video paused']);
 playback.start(video,()=>stopped.push('video paused again'));
 assert.deepEqual(stopped,['video paused','iframe removed']);
});
test('replaying the same trailer does not stop itself; old cleanup cannot release a new owner',()=>{
 const playback=createTrailerPlayback(), a=Symbol(), b=Symbol(), c=Symbol();let stopped=0;
 playback.start(a,()=>stopped++);playback.start(a,()=>stopped++);
 assert.equal(stopped,0);
 playback.start(b,()=>stopped++);playback.release(a);
 playback.start(c,()=>stopped++);assert.equal(stopped,2);
 playback.release(c);playback.start(a,()=>stopped++);assert.equal(stopped,2);
});
