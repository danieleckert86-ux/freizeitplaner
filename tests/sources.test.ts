import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseSource,loadSource,sources} from '../lib/sources.ts';
test('City: entities, duplicate sessions and missing facts',()=>{
 const records=[{id:1,name:'Film &amp; Kultur',permalink:'https://www.augsburg-city.de/events/1/',startDate:'2026-11-10',startDateTime:'2026-11-10 19:00',location:false},{id:1,name:'duplicate',permalink:'https://www.augsburg-city.de/events/1/',startDate:'2026-11-10',startDateTime:'2026-11-10 19:00'},{id:2,name:'unsafe',permalink:'javascript:alert(1)',startDate:'2026-11-10'}];
 const parsed=parseSource('city-events',`<div data-events="${JSON.stringify(records).replaceAll('"','&quot;')}">`);assert.equal(parsed.length,1);assert.equal(parsed[0].title,'Film & Kultur');assert.equal(parsed[0].location,undefined);assert.equal(parsed[0].time,undefined);
});
test('City: changed format fails visibly',()=>assert.throws(()=>parseSource('city-events','<h1>Sorry</h1>')));
test('Openings: month is retained without inventing a day',()=>{const p=parseSource('openings','<h2>Neueröffnungen im November 2026</h2><li class="places-place listing-1"><a href="https://www.augsburg-city.de/listings/1">Café</a></li>');assert.equal(p[0].month,'November 2026');assert.equal(p[0].date,undefined);});
test('Muehle: correct year across months, title and original URL',()=>{const p=parseSource('muehle','<h2>Dezember 2026</h2><article id="event-1" data-genre-slug="musik"><a href="/programm/1/"><div class="card-date subtitle">31.12.</div><h3>Musik</h3></a></article><h2>Januar 2027</h2><article id="event-2"><a href="/programm/2/"><div class="card-date subtitle">02.01.</div><h3>Kultur</h3></a></article>');assert.equal(p[0].date,'2026-12-31');assert.equal(p[1].date,'2027-01-02');assert.equal(p[1].url,'https://www.kresslesmuehle.de/programm/2/');});
test('Fetch failure is not a successful empty result; failed requests are throttled',async()=>{const original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;return new Response('fail',{status:503});};try{const source={...sources[0],id:'isolated-failure'};const a=await loadSource(source);const b=await loadSource(source);assert.equal(a.status,'error');assert.equal(a.checkedAt,null);assert.match(a.error!,/503/);assert.equal(b.attemptedAt,a.attemptedAt);assert.equal(calls,1);}finally{globalThis.fetch=original;}});
test('Refresh failure retains last successful timestamp and independent source data',async()=>{
 const original=globalThis.fetch,clock=Date.now;let failed=false;
 globalThis.fetch=async(_url,options)=>{assert.equal(options?.cache,'no-store');const response=failed?new Response('down',{status:502}):new Response('<h2>Neueröffnungen im November 2026</h2><li class="places-place"><a href="https://www.augsburg-city.de/listings/test">Café Test</a></li>');Object.defineProperty(response,'url',{value:String(_url)});return response;};
 try{const source=sources.find(s=>s.id==='openings')!;const first=await loadSource(source);assert.equal(first.status,'ok');Date.now=()=>clock()+16*60*1000;failed=true;const second=await loadSource(source);assert.equal(second.status,'stale');assert.equal(second.checkedAt,first.checkedAt);assert.deepEqual(second.items,first.items);assert.match(second.error!,/502/);}finally{globalThis.fetch=original;Date.now=clock;}
});
test('Kresslesmühle cards use original source photos, rejecting unrelated image hosts',()=>{
 const card=(src:string)=>`<h2>November 2026</h2><article id="event-1" data-genre-slug="musik"><a href="/programm/1/"><img src="${src}"/><div class="card-date">14.11.</div><h3>Abend</h3></a></article>`;
 assert.equal(parseSource('muehle',card('https://cdn.reservix.com/photo.jpg'))[0].image,'https://cdn.reservix.com/photo.jpg');assert.equal(parseSource('muehle',card('https://evil.test/photo.jpg'))[0].image,undefined);assert.equal(parseSource('muehle',card('/photo.jpg'))[0].image,'https://www.kresslesmuehle.de/photo.jpg');
});
