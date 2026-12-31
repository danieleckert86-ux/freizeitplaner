import test from 'node:test';
import assert from 'node:assert/strict';
import {newestGoodbyeEpisode,goodbyeFeedConfirmed} from '../lib/goodbye-top-pick.ts';
import type {Episode,GoodbyeOverview} from '../lib/goodbye.ts';
const now=new Date('2026-12-23T23:15:00Z');
const current='2026-12-23T23:10:00Z';
const episode=(id:number,date:string,detailDate=date):Episode=>({id:'rtl:'+id,number:id,title:'Folge '+id,url:'https://plus.rtl.de/goodbye-deutschland-die-auswanderer-p_9624/video/test-c_'+id,listedAt:date,detailDate,label:'Neu',detailCheckedAt:current,detailAttemptedAt:current});
const feed=(episodes:Episode[],status:GoodbyeOverview['status']='ok'):GoodbyeOverview=>({listingVersion:2,from:'2026-12-11',to:'2026-12-24',checkedAt:current,attemptedAt:current,status,episodes});
test('Pick exactly the newest confirmed available Goodbye episode; exclude older dates and even short-gap repeats',()=>{
 const latest=episode(2,'2026-12-18');
 assert.deepEqual(newestGoodbyeEpisode(feed([episode(4,'2026-12-25'),episode(3,'2026-12-21','2026-12-20'),episode(1,'2026-12-11'),latest]),now),latest);
 assert.equal(newestGoodbyeEpisode(feed([episode(1,'2026-12-10'),{...latest,label:'Wiederholung'},{...latest,detailDate:undefined}]),now),null);
});
test('Partial source allows only individually confirmed episodes; no stale, unchecked, mismatched URL or fake results',()=>{
 const latest=episode(2,'2026-12-18');
 assert.equal(newestGoodbyeEpisode(feed([latest],'stale'),now),null);
 assert.equal(newestGoodbyeEpisode(feed([{...latest,error:'failed detail'}],'partial'),now),null);
 assert.equal(newestGoodbyeEpisode(feed([{...latest,detailCheckedAt:'2026-12-21T07:00:00Z'}]),now),null);
 assert.equal(newestGoodbyeEpisode(feed([{...latest,url:latest.url.replace('c_2','c_3')}]),now),null);
 assert.equal(newestGoodbyeEpisode(feed([{...latest,url:'https://example.com/'}]),now),null);
 assert.equal(newestGoodbyeEpisode(feed([latest],'partial'),now)?.id,latest.id);
 assert.equal(goodbyeFeedConfirmed({...feed([latest]),to:'2026-12-23'},now),false);
 assert.equal(goodbyeFeedConfirmed({...feed([latest]),checkedAt:'2026-12-23T20:00:00Z'},now),false);
});
test('Streaming reserves one slot and preserves editorial picks, no RTL fetch for cinema',async()=>{
 const {readFile}=await import('node:fs/promises');
 const code=await readFile(new URL('../components/MediaTopPicks.tsx',import.meta.url),'utf8');
 assert.match(code,/if\(kind==='streaming'\)\{/);
 assert.match(code,/\/api\/streaming\/goodbye/);assert.match(code,/\.slice\(0,goodbye\?2:3\)/);
 assert.match(code,/rank=\{index\+\(goodbye\?2:1\)\}/);
});

test('Official early streaming release qualifies; future, stale, spoofed, repeated and expired releases do not',()=>{
 const future={...episode(2,'2026-12-28'),streamDate:'2026-12-22',streamDateCheckedAt:current,streamUrl:'https://plus.rtl.de/video-tv/shows/goodbye-deutschland-die-auswanderer-771084/2026-12-123/episode-2-test-123'};
 assert.equal(newestGoodbyeEpisode(feed([future]),now)?.id,'rtl:2');
 for(const patch of [{streamDate:'2026-12-25'},{streamDate:'2026-12-10'},{streamDateCheckedAt:'2026-12-21T07:00:00Z'},{streamUrl:'https://example.com/episode-2-test-123'},{label:'Wiederholung' as const},{detailDate:'2025-01-01'}]){
  assert.equal(newestGoodbyeEpisode(feed([{...future,...patch}]),now),null);
 }
 const past=episode(1,'2026-12-23');
 assert.equal(newestGoodbyeEpisode(feed([future,past]),now)?.id,'rtl:1');
});
