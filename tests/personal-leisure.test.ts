import test from 'node:test';
import assert from 'node:assert/strict';
import {displayLeisure,parseLeisureEdition,weekendFor} from '../lib/personal-leisure.ts';
const idea={title:'Café',date:'2026-12-24',latest_start:'10:00',time_window:'9 bis 11 Uhr',place:'Augsburg',description:'Frühstück',duration:'1 Stunde',transport:'zu Fuß',cost:'ca. 10 €',condition:'Geöffnet',source_url:'https://example.com/'};
const weekend={...idea,title:'Garten',date:'2026-12-26'};
const row={edition_date:'2026-12-24',published_at:'2026-12-23T22:00:00Z',status:'complete',today_ideas:[idea],weekend_ideas:[weekend]};
test('parses JSON and validates limits, dates, duplicate titles, links',()=>{
 assert.deepEqual(parseLeisureEdition({...row,today_ideas:JSON.stringify(row.today_ideas)}),row);
 assert.equal(parseLeisureEdition({...row,today_ideas:[idea,idea,idea]}),null);
 assert.equal(parseLeisureEdition({...row,today_ideas:[{...idea,date:'2026-12-25'}]}),null);
 assert.equal(parseLeisureEdition({...row,weekend_ideas:[{...weekend,date:'2026-12-28'}]}),null);
 assert.equal(parseLeisureEdition({...row,today_ideas:[{...idea,source_url:'javascript:alert(1)'}]}),null);
 assert.equal(parseLeisureEdition({...row,weekend_ideas:[{...weekend,title:'Café'}]}),null);
});
test('uses Berlin local time, tomorrow preview and hides expired ideas',()=>{
 const parsed=parseLeisureEdition(row);
 const preview=displayLeisure(parsed,new Date('2026-12-23T22:00:00Z'));
 assert.equal(preview.todayLabel,'Morgen');assert.equal(preview.today.length,1);assert.equal(preview.weekend.length,1);
 const today=displayLeisure(parsed,new Date('2026-12-24T08:00:00Z'));
 assert.equal(today.todayLabel,'Heute');assert.equal(today.today.length,1);
 assert.equal(displayLeisure(parsed,new Date('2026-12-24T09:01:00Z')).today.length,0);
 assert.equal(displayLeisure(parsed,new Date('2026-12-25T09:00:00Z')).today.length,0);
 assert.equal(displayLeisure(parsed,new Date('2026-12-27T09:00:00Z')).weekend.length,0);
 assert.deepEqual(weekendFor('2026-12-27'),{start:'2027-01-02',end:'2027-01-03'});
});

test('Today and Weekend belongs to Events only; events and weekly overview remain intact',async()=>{
 const {readFile}=await import('node:fs/promises');
 const [events,aktiv,page]=await Promise.all(['../components/EventsSection.tsx','../components/AktivSection.tsx','../app/page.tsx'].map(path=>readFile(new URL(path,import.meta.url),'utf8')));
 assert.match(events,/<LeisureIdeas refreshVersion=\{refreshVersion\}\/>/);
 assert.match(events,/filterPersonalEvents\(/);
 assert.match(events,/<EventDateFilter /);
 assert.doesNotMatch(aktiv,/LeisureIdeas/);
 assert.match(aktiv,/Deine Wochenübersicht/);
 assert.match(page,/active==='city-events'&&<EventsSection/);
 assert.match(page,/active==='aktiv'&&<AktivSection/);
});

test('Navigation displays the seven approved labels while preserving route IDs',async()=>{
 const {readFile}=await import('node:fs/promises');
 const page=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8');
 const expected=[['aktiv','Wochenziele'],['city-events','Freizeit & Events'],['tours','Ausflüge & Touren'],['openings','Neu in Augsburg'],['news','Nachrichten'],['immobilien','Wohn- & Gartenradar'],['jobs','Jobradar'],['weather','Wetter'],['kayak','Sport'],['cinema','Kino & Streaming'],['bees','Bienen']];
 for(const [id,name] of expected)assert.ok(page.includes(`id:'${id}',name:'${name}'`),id);
 assert.match(page,/url.searchParams.set\('bereich',id\)/);
});
