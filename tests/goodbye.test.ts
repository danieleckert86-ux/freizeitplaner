import {test} from 'node:test';import assert from 'node:assert/strict';
import {GOODBYE_SOURCE,collectGoodbye,dateValue,episodeLabel,goodbyeWindow,parseGoodbyeList} from '../lib/goodbye.ts';
const now=new Date('2026-11-12T12:00:00Z');
const url=(id=1)=>GOODBYE_SOURCE+'/video/test-c_'+id;
const card=(date:string,id=1)=>`<a href="${url(id)}">Goodbye Deutschland! Die Auswanderer Mo, ${date} • 2026-11 • Folge ${id} • Beispiel ${id}</a>`;
const detail=(date:string,id=1)=>`<title>Folge ${id} vom ${date} - Goodbye Deutschland! Die Auswanderer | RTL+</title><link rel="canonical" href="${url(id)}">`;
test('Fourteen Berlin days across year boundary; valid dates and exact repeat cutoff',()=>{
 assert.deepEqual(goodbyeWindow(new Date('2026-12-31T23:30:00Z')),{from:'2026-12-19',to:'2027-01-01'});
 assert.equal(dateValue('31.02.2026'),undefined);assert.equal(dateValue('99.99.2026'),undefined);
 assert.equal(episodeLabel('2026-11-09','2026-10-26'),'Wiederholung');assert.equal(episodeLabel('2026-11-09','2026-10-27'),'Neu');
 assert.equal(episodeLabel('2026-11-09'),'Datum ungeklärt');assert.equal(episodeLabel('2026-11-09','2026-11-10'),'Datum ungeklärt');
});
test('Only main show, stable IDs; future entries retained and expired entries excluded before details; repeated IDs once',async()=>{
 const page=card('09.11.2026')+card('09.11.2026')+card('13.11.2026',2)+card('29.10.2026',3)+card('30.10.2026',4)+`<a href="https://evil.test${new URL(url(5)).pathname}">Mo, 09.11.2026 • Folge 5 • Other</a>`+`<a href="/caro-andreas/video/test-c_6">Mo, 09.11.2026 • Folge 6 • Spinoff</a>`;
 assert.equal(parseGoodbyeList(page).length,4);const calls:string[]=[];
 const result=await collectGoodbye({now,request:async u=>{calls.push(u);return u===GOODBYE_SOURCE?page:u===url(1)?detail('17.03.2025'):u===url(2)?detail('12.11.2026',2):detail('30.10.2026',4);}});
 assert.equal(result.episodes.length,3);assert.deepEqual(result.episodes.map(e=>e.label),['Neu','Wiederholung','Neu']);assert.equal(calls.length,4);
});
test('One failed detail does not block peers; source failure retains real timestamps and only window data',async()=>{
 const first=await collectGoodbye({now,request:async u=>u===GOODBYE_SOURCE?card('09.11.2026')+card('02.11.2026',2):u===url(1)?detail('17.03.2025'):Promise.reject(Error('HTTP 502'))});
 assert.equal(first.status,'partial');assert.equal(first.episodes[0].label,'Wiederholung');assert.equal(first.episodes[1].label,'Datum ungeklärt');assert.equal(first.episodes[1].detailCheckedAt,null);
 const failed=await collectGoodbye({now:new Date('2026-11-13T12:00:00Z'),previous:first,request:async()=>{throw Error('Timeout');}});
 assert.equal(failed.status,'stale');assert.equal(failed.checkedAt,first.checkedAt);assert.notEqual(failed.attemptedAt,first.attemptedAt);
});
test('Cached detail date is reused without renewing its source timestamp; wrong canonical cannot verify a peer',async()=>{
 const first=await collectGoodbye({now,request:async u=>u===GOODBYE_SOURCE?card('09.11.2026'):detail('17.03.2025')});let count=0;
 const second=await collectGoodbye({now:new Date(+now+3600000),previous:first,request:async()=>{count++;return card('09.11.2026');}});
 assert.equal(count,1);assert.equal(second.episodes[0].detailCheckedAt,first.episodes[0].detailCheckedAt);
 const wrong=await collectGoodbye({now,request:async u=>u===GOODBYE_SOURCE?card('09.11.2026'):detail('17.03.2025',2)});
 assert.equal(wrong.episodes[0].detailCheckedAt,null);assert.equal(wrong.episodes[0].label,'Datum ungeklärt');
});
test('Missing detail dates and missing previous month are explicitly partial, never a verified empty success',async()=>{
 const missing=await collectGoodbye({now,request:async u=>u===GOODBYE_SOURCE?card('09.11.2026'):'<title>RTL+</title>'});
 assert.equal(missing.status,'partial');assert.equal(missing.episodes[0].label,'Datum ungeklärt');
 const month=await collectGoodbye({now:new Date('2026-11-03T12:00:00Z'),request:async u=>u===GOODBYE_SOURCE?card('02.11.2026'):detail('02.11.2026')});
 assert.equal(month.status,'partial');assert.match(month.error!,/Vormonat/);
});

test('A future listing for the same episode is retained once with the latest RTL date',async()=>{
 const result=await collectGoodbye({now,request:async u=>u===GOODBYE_SOURCE?card('16.11.2026')+card('09.11.2026'):detail('17.03.2025')});
 assert.equal(result.episodes.length,1);assert.equal(result.episodes[0].listedAt,'2026-11-16');
});

test('November 16 episodes appear before their listed date with both new and repeat labels',async()=>{
 const result=await collectGoodbye({now,request:async u=>u===GOODBYE_SOURCE?card('16.11.2026')+card('16.11.2026',2):u===url(1)?detail('06.10.2025'):detail('16.11.2026',2)});
 assert.equal(result.episodes.length,2);assert.equal(result.episodes[0].label,'Wiederholung');assert.equal(result.episodes[1].label,'Neu');assert.equal(result.to,'2026-11-12');assert.equal(result.listingVersion,2);
});
test('A failed refresh preserves future listings and their genuine successful timestamps',async()=>{
 const first=await collectGoodbye({now,request:async u=>u===GOODBYE_SOURCE?card('16.11.2026'):detail('06.10.2025')});
 const failed=await collectGoodbye({now:new Date(+now+3600000),previous:first,request:async()=>{throw Error('Timeout');}});
 assert.equal(failed.episodes.length,1);assert.equal(failed.episodes[0].listedAt,'2026-11-16');assert.equal(failed.checkedAt,first.checkedAt);assert.equal(failed.episodes[0].detailCheckedAt,first.episodes[0].detailCheckedAt);
});

test('RTL editorial streaming date is matched by exact title and episode number, before the TV date',async()=>{
 const future=new Date('2026-12-31T12:00:00Z');
 const title='Mallorca: Herzinfarkt bei Steff? Familie Sell: Mama wird DJ';
 const list=card('04.01.2027').replace('Beispiel 1',title)+card('04.01.2027',2);
 const channel='https://plus.rtl.de/video-tv/shows/goodbye-deutschland-die-auswanderer-771084/2027-1-123/episode-1-mallorca-123';
 const editorial='<section><h2>Goodbye Deutschland auf RTL+</h2><a href="'+channel+'?utm_source=rtl"><div class="Episode_date__abc">So., 27.12.2026</div><h3>'+title+'</h3></a></section>';
 const result=await collectGoodbye({now:future,request:async u=>u===GOODBYE_SOURCE?list:u===url(1)?detail('04.01.2027'):detail('17.03.2025',2),requestStreaming:async()=>editorial});
 const {newestGoodbyeEpisode}=await import('../lib/goodbye-top-pick.ts');
 assert.equal(result.streamSourceStatus,'ok');
 assert.equal(result.episodes[0].streamDate,'2026-12-27');assert.equal(result.episodes[0].streamUrl,channel);
 assert.equal(result.episodes[1].streamDate,undefined);
 assert.equal(newestGoodbyeEpisode(result,future)?.id,'rtl:1');
 const wrong=await collectGoodbye({now:future,request:async u=>u===GOODBYE_SOURCE?list:detail('04.01.2027'),requestStreaming:async()=>editorial.replace('episode-1-','episode-6-')});
 assert.equal(newestGoodbyeEpisode(wrong,future),null);
 const failed=await collectGoodbye({now:future,request:async u=>u===GOODBYE_SOURCE?list:detail('04.01.2027'),requestStreaming:async()=>{throw Error('offline');}});
 assert.equal(failed.status,'partial');assert.equal(newestGoodbyeEpisode(failed,future),null);
});
