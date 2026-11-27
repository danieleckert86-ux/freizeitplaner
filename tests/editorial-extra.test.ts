import test from 'node:test';import assert from 'node:assert/strict';
import {articleDates,parseLifeguide,parseLifeguideDetail,parseSzeneMagazineLinks,parseSzeneMagazine} from '../lib/editorial-extra.ts';
import {parseHalloArticle,selectHighlights,selectUndated} from '../lib/event-highlights.ts';
const now=new Date('2026-11-12T08:00:00Z');
const card=(title:string,date:string,last?:string)=>`<div class="category-col"><span class="category">Natur</span><div class="date-label">14 Nov</div><div class="title"><a href="/de/kalender/${title}">${title}</a></div><time datetime="${date}"></time>${last?`<time datetime="${last}"></time>`:''}<img src="/photo.jpg"><div class="untertitle">Ein Ausflug in die Region.</div><div class="st-number">, Ort: Am Park 1</div><div class="ort">, Augsburg</div></div>`;
test('Lifeguide retains structured dates, original images and real ongoing date ranges',()=>{
 const parsed=parseLifeguide('<div class="view-kalender">'+card('Natur','2026-11-14T11:30:00+01:00','2026-11-14T12:30:00+01:00')+'</div>');
 assert.equal(parsed[0].date,'2026-11-14');assert.equal(parsed[0].time,'11:30');assert.equal(parsed[0].location,'Am Park 1, Augsburg');assert.equal(parsed[0].image,'https://lifeguide-augsburg.de/photo.jpg');
 const range={...parsed[0],date:'2026-10-01',endDate:'2027-05-31'};const selected=selectHighlights([range],[],now);assert.equal(selected.length,1);assert.equal(selected[0].date,'2026-10-01');assert.equal(selected[0].endDate,'2027-05-31');
 assert.throws(()=>parseLifeguide('<h1>Unavailable</h1>'));
});
test('Ambiguous all-day overview date must use detail page before asserting a date',()=>{
 const [c]=parseLifeguide('<div class="view-kalender">'+card('Climate','2026-11-13')+'</div>');assert.equal(c.date,undefined);assert.equal(c.needsDetail,true);
 const detail=parseLifeguideDetail('<article><div class="field--name-field-event-termin"><time datetime="2026-11-09"></time><time datetime="2026-11-13"></time></div></article>',c);
 assert.equal(detail.date,'2026-11-09');assert.equal(detail.endDate,'2026-11-13');assert.equal(selectHighlights([detail],[],now).length,1);
});
test('Magazine recommendations are discovered outside the daily tips and keep their original image',()=>{
 const [c]=parseSzeneMagazineLinks('<div class="front-view-magazin"><div class="views-row"><div class="views-field-title"><a href="/magazin/kultur/concert">Concert</a></div><img src="/preview.jpg"></div></div><a href="/events/ordinary">Not a tip</a>');
 const parsed=parseSzeneMagazine('<article><h1>Never travelling alone</h1><div class="node__summary">Benefizkonzert am 14. November im Abraxas</div><div class="field--name-body"><p>Sa. 14.11., 20:00 Uhr</p></div><div class="field--name-field-medienbild-media"><img src="/original.jpg"></div></article>',c,now);
 assert.equal(parsed.date,'2026-11-14');assert.equal(parsed.time,'20:00');assert.equal(parsed.image,'https://www.neue-szene.de/original.jpg');
});
test('Article dates retain ranges, cross-year end dates, explicit years and reject invalid days',()=>{
 assert.deepEqual(articleDates('Festival am 13. und 14. November 2026',now),{date:'2026-11-13',endDate:'2026-11-14'});
 assert.deepEqual(articleDates('Festival am 13.+14.11.2026',now),{date:'2026-11-13',endDate:'2026-11-14'});
 assert.deepEqual(articleDates('Ab dem 6. November bis zum 10. Januar',now),{date:'2026-11-06',endDate:'2027-01-10'});
 assert.equal(articleDates('Am 31. Februar 2026',now).date,undefined);
 assert.equal(articleDates('Am 14. November 2025',now).date,'2025-11-14');
});
test('Hallo uses a labelled article cover, never fabricates an event photo; undated tips stay separate',()=>{
 const [c]=parseHalloArticle('<meta property="og:image" content="https://cdn.example/photo.jpg"><h3>Ein kreativer Abend</h3><p>In diesem Monat gibt es spannende kreative Workshops in einem schönen Augsburger Café.</p>','https://www.hallo-augsburg.de/tipps');
 assert.equal(c.image,'https://cdn.example/photo.jpg');assert.match(c.imageNote!,/Artikelbild/);
 assert.deepEqual(selectHighlights([c],[],now),[]);const unknown=selectUndated([c],[],now);assert.equal(unknown.length,1);assert.equal(unknown[0].context,undefined);
 const old={...c,date:'2026-10-01'};assert.deepEqual(selectUndated([old],[],now),[]);
});
test('One event from three sources merges credits, preferring an actual event photo over a general article cover',()=>{
 const a={id:'1',title:'Shared concert',url:'https://www.hallo-augsburg.de/tipps',date:'2026-11-14',image:'https://cdn.example/article.jpg',imageNote:'Artikelbild',recommendations:[{name:'Hallo Augsburg' as const,url:'https://www.hallo-augsburg.de/tipps'}]};
 const b={...a,id:'2',url:'https://www.neue-szene.de/concert',image:'https://www.neue-szene.de/event.jpg',imageNote:undefined,recommendations:[{name:'Neue Szene' as const,url:'https://www.neue-szene.de/concert'}]};
 const c={...b,id:'3',recommendations:[{name:'Lifeguide Augsburg' as const,url:'https://lifeguide-augsburg.de/de/kalender/concert'}]};
 const [result]=selectHighlights([a,b,c],[],now);assert.equal(result.recommendations.length,3);assert.equal(result.image,b.image);assert.equal(result.imageNote,undefined);
});

test('A magazine program can have a later confirmed date after an expired first occurrence',()=>{
 const c={id:'stage',title:'Bühne im November',url:'https://www.neue-szene.de/magazin/buehne',recommendations:[{name:'Neue Szene' as const,url:'https://www.neue-szene.de/magazin/buehne'}]};
 const parsed=parseSzeneMagazine('<article><h1>Novemberprogramm</h1><div class="field--name-body"><p>Am 6. November 2026 die erste Vorstellung.</p><p>Am 14. November 2026 folgt die nächste Vorstellung.</p></div></article>',c,now);
 assert.equal(parsed.date,'2026-11-14');
});
