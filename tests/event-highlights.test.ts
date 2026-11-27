import test from 'node:test';
import assert from 'node:assert/strict';
import {dateWindow,parseSzeneTips,parseSzeneDetail,parseHalloFeed,parseHalloArticle,selectHighlights,loadHighlights,trimHighlights} from '../lib/event-highlights.ts';
const now=new Date('2026-11-11T21:00:00Z');
const rec=[{name:'Neue Szene' as const,url:'https://www.neue-szene.de/tipp'}];
const base={id:'a',title:'Ansa Sauermann – Solo',url:rec[0].url,recommendations:rec};
test('7 local calendar days, including today, across the year boundary',()=>{
 assert.deepEqual(dateWindow(now),{start:'2026-11-11',end:'2026-11-17'});
 assert.deepEqual(dateWindow(new Date('2026-12-31T23:30:00Z')),{start:'2027-01-01',end:'2027-01-07'});
});
test('editorial tips only; ordinary event lists do not enter the selection',()=>{
 const html='<div class="front-view-termine view-display-id-attachment_1"><div class="views-row"><div class="views-field-title"><a href="/tipp">Ansa Sauermann</a></div></div></div><div class="view-events"><div class="views-row"><a href="/ordinary">Ordinary event</a></div></div>';
 assert.equal(parseSzeneTips(html).length,1);
 assert.throws(()=>parseSzeneTips('<div>No known editorial block</div>'));
 const city=[{id:'1',title:'Popular event',url:'https://www.augsburg-city.de/events/1',date:'2026-11-12'}];
 assert.deepEqual(selectHighlights([],city,now),[]);
});
test('explicit performance time takes precedence over the admission time',()=>{
 const parsed=parseSzeneDetail('<article><div class="event-date">Do 12 Nov 2026 - 19:00</div><div class="field--name-body">Einlass 19.00 Uhr | Beginn 19.30 Uhr | Ende 22.00 Uhr. Vorverkauf: 22 € zzgl. Gebühren</div></article>',base);
 assert.equal(parsed.date,'2026-11-12');assert.equal(parsed.time,'19:30');assert.equal(parsed.price,'Vorverkauf: 22 € zzgl. Gebühren');
});
test('same event recommended by both sources is merged and both credits are retained',()=>{
 const city=[{id:'1',title:base.title,url:'https://www.augsburg-city.de/events/1',date:'2026-11-12',location:'Soho Stage'}];
 const a={...base,date:'2026-11-12'};
 const b={...base,id:'b',title:'Konzert: Ansa Sauermann – Solo',url:'https://www.hallo-augsburg.de/tipps',recommendations:[{name:'Hallo Augsburg' as const,url:'https://www.hallo-augsburg.de/tipps'}]};
 const results=selectHighlights([a,b],city,now);assert.equal(results.length,1);assert.equal(results[0].recommendations.length,2);assert.equal(results[0].location,'Soho Stage');
});
test('past article date is never shifted to a future repeated event',()=>{
 const c={...base,url:'https://www.hallo-augsburg.de/tipps',context:'Am 7. November spielt Ansa Sauermann – Solo.',recommendations:[{name:'Hallo Augsburg' as const,url:'https://www.hallo-augsburg.de/tipps'}]};
 const city=[{id:'1',title:base.title,url:'https://www.augsburg-city.de/events/1',date:'2026-11-20'}];
 assert.deepEqual(selectHighlights([c],city,now),[]);
});
test('only dated suggestions inside the window; all source categories are retained',()=>{
 const candidates=[{...base,id:'1',date:'2026-11-10'},{...base,id:'2',date:'2026-11-25'},{...base,id:'3',title:'Club-Tipp',category:'Clubland',date:'2026-11-12'},{...base,id:'4',title:'Kinder-Tipp',category:'Kinder',date:'2026-11-12'},{...base,id:'5'}];
 assert.equal(selectHighlights(candidates,[],now).length,2);
});
test('RSS discovers current articles and skips expired weekend collections and external links',()=>{
 const item=(title:string,link:string,pub:string)=>`<item><title>${title}</title><link>${link}</link><pubDate>${pub}</pubDate></item>`;
 const feed='<rss><channel>'+item('7 Tipps für November','https://www.hallo-augsburg.de/month','Thu, 05 Nov 2026 08:00:00 GMT')+item('Das ist am Wochenende in Augsburg los','https://www.hallo-augsburg.de/old-weekend','Thu, 05 Nov 2026 08:00:00 GMT')+item('Tipps','https://evil.example/test','Tue, 10 Nov 2026 08:00:00 GMT')+'</channel></rss>';
 assert.deepEqual(parseHalloFeed(feed,now).map(x=>x.url),['https://www.hallo-augsburg.de/month']);
});
test('Hallo article sections become individually dated cards, without inventing prices',()=>{
 const parsed=parseHalloArticle('<div><h3>Intro without section</h3></div><div><h3>Weihnachts-Kinusaiga im Café Flora</h3><p>Am 14. November lernt ihr die Kinusaiga-Technik kennen und gestaltet gemeinsam Weihnachtsdekoration.</p></div>','https://www.hallo-augsburg.de/month');
 assert.equal(parsed[0].description,'Am 14. November lernt ihr die Kinusaiga-Technik kennen und gestaltet gemeinsam Weihnachtsdekoration.');
 const results=selectHighlights(parsed,[],now);assert.equal(results.length,1);assert.equal(results[0].date,'2026-11-14');assert.equal(results[0].price,undefined);
});
test('source failures retain recommendations and original successful timestamps, with visible stale status',async()=>{
 const original=globalThis.fetch;let failing=false;
 globalThis.fetch=async input=>{
  if(failing)throw Error('offline');const link=String(input);let body='';
  if(link.includes('lifeguide-augsburg'))body='<div class="view-kalender"><div class="view-empty">Keine Termine</div></div>';
  else if(link.endsWith('Newsfeed'))body='<rss><channel/></rss>';
  else if(link==='https://www.neue-szene.de/')body='<div class="front-view-termine view-display-id-attachment_1">'+Array.from({length:14},(_,i)=>'<div class="views-row"><div class="views-field-title"><a href="/tipp-'+i+'">Redaktionstipp '+i+'</a></div></div>').join('')+'</div>';
  else if(link.includes('neue-szene'))body='<article><div class="event-date">Do 12 Nov 2026 - 19:30</div><div class="field--name-body">Ein kleiner Konzertabend mit Liedern und Geschichten.</div></article>';
  else body='<div data-events="'+JSON.stringify([{id:1,name:'Ansa Sauermann',permalink:'https://www.augsburg-city.de/events/1',startDate:'2026-11-12'}]).replaceAll('"','&quot;')+'"></div>';
  const response=new Response(body);Object.defineProperty(response,'url',{value:link});return response;
 };
 try{
  const first=await loadHighlights(new Date('2026-11-11T08:00:00Z'));assert.equal(first.status,'ok');assert.equal(first.items.length,14);
  failing=true;const stale=await loadHighlights(new Date('2026-11-11T15:00:00Z'));assert.equal(stale.status,'stale');assert.equal(stale.items.length,14);assert.equal(stale.checkedAt,first.checkedAt);assert.equal(stale.sources[0].status,'stale');assert.equal(stale.sources[0].checkedAt,first.sources[0].checkedAt);
 }finally{globalThis.fetch=original;}
});

test('A failing Lifeguide source cannot block independently valid editorial recommendations',async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async input=>{const link=String(input);if(link.includes('lifeguide-augsburg'))return new Response('down',{status:502});
 let body=link.endsWith('Newsfeed')?'<rss><channel/></rss>':link==='https://www.neue-szene.de/'?'<div class="front-view-termine view-display-id-attachment_1"><div class="views-row"><div class="views-field-title"><a href="/new">Solo concert</a></div></div></div>':'<article><div class="event-date">Mi 02 Dez 2026 - 19:00</div><div class="field--name-body">Ein unabhängiger Konzertabend.</div></article>';
 const response=new Response(body);Object.defineProperty(response,'url',{value:link});return response;};
 try{const result=await loadHighlights(new Date('2026-12-01T08:00:00Z'));assert.equal(result.items.length,1);assert.equal(result.sources.find(s=>s.name==='Lifeguide Augsburg')?.status,'error');assert.equal(result.sources.find(s=>s.name==='Neue Szene')?.status,'ok');}finally{globalThis.fetch=original;}
});

test('Seven-day boundary and wider cached results preserve genuine timestamps',()=>{
 const window=dateWindow(now);const candidates=[{...base,date:'2026-11-17'},{...base,id:'next',title:'Later',date:'2026-11-18'}];
 assert.equal(selectHighlights(candidates,[],now).length,1);
 const data={...window,end:'2026-11-24',items:candidates.map(c=>({...c,date:c.date})),sources:[],attemptedAt:'2026-11-11T08:00:00Z',checkedAt:'2026-11-11T08:00:00Z',status:'ok' as const,eligibleCount:2};
 const result=trimHighlights(data,window);assert.equal(result.items.length,1);assert.equal(result.end,'2026-11-17');assert.equal(result.checkedAt,data.checkedAt);assert.equal(result.attemptedAt,data.attemptedAt);
});
