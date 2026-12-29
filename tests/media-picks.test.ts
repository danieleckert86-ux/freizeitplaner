import test from 'node:test';
import assert from 'node:assert/strict';
import {publicMediaPick,publicMediaPicks,verifyCinemaPick,verifyStreamingPick,upcomingShows,savedPick,watchedPick} from '../lib/media-picks.ts';
import type {Program} from '../lib/cinema.ts';
import type {StreamingOverview,StreamingTitle} from '../lib/streaming.ts';
import type {CatalogResult} from '../lib/watchlist-catalog.ts';
import type {WatchlistEntry} from '../lib/media-watchlist.ts';
const now=new Date('2026-12-24T08:00:00Z'),stamp=now.toISOString(),tomorrow='2026-12-25';
const base={kind:'cinema',position:'1',media_id:'123',provider:null,media_type:'movie',title:'Testfilm',year:'2026',play_date:tomorrow,
 imdb_rating:'7.8',imdb_url:'https://www.imdb.com/title/tt123/',reason:'Konkrete inhaltlich geprüfte Begründung.',caveat:null,
 description_url:'https://example.org/official',review_url:'https://example.com/review',review_label:'Kritik',checked_at:stamp,valid_until:'2026-12-26'};
const cinema=publicMediaPick(base)!;
const stream=publicMediaPick({...base,kind:'streaming',media_id:'ts123',provider:'netflix',media_type:'series',play_date:null,title:'Testserie'})!;
const program:Program={date:tomorrow,sourceUrl:'https://www.kino-zeit.de',films:[{id:'123',title:'Testfilm',detailUrl:'https://www.kino-zeit.de/node/123',shows:[{cinema:'Liliom',time:'19:30'}]}],status:'ok',checkedAt:stamp,attemptedAt:stamp};
const title:StreamingTitle={id:'ts123',title:'Testserie',type:'series',provider:'netflix',year:2026,url:'https://www.justwatch.com/de/Serie/test',watchUrl:'https://www.netflix.com/title/1',addedAt:'2026-12-24',rating:7.8,ratingSource:'IMDb',ratingCheckedAt:stamp};
const feed:StreamingOverview={provider:'netflix',from:'2026-12-11',to:'2026-12-24',sourceUrl:'https://www.justwatch.com',titles:[title],days:[{date:'2026-12-24',titles:[title],total:1,received:1,status:'ok',checkedAt:stamp,attemptedAt:stamp}],status:'ok',checkedAt:stamp,attemptedAt:stamp,total:1,received:1};
const catalog:CatalogResult={status:'ok',checkedAt:stamp,attemptedAt:stamp,id:'ts123',title:'Testserie',type:'series',year:2026,services:[{service:'netflix',status:'subscription',url:'https://www.netflix.com/title/1'}],rating:{source:'IMDb',value:8.1}};
test('curated picks require real IMDb >=7.8, valid sources, 2006+, proper identity and distinct sources',()=>{
 assert.equal(cinema.imdb_rating,7.8);assert.equal(cinema.position,1);
 for(const bad of [{imdb_rating:7.7},{imdb_url:'https://www.moviepilot.de/movies/test'},{description_url:'javascript:alert(1)'},{review_url:base.description_url},{year:'2005'},{position:'4'},{play_date:'2026-02-30'},{provider:'netflix'}])assert.equal(publicMediaPick({...base,...bad}),null);
 assert.equal(publicMediaPick({...base,imdb_url:'https://www.imdb.com/title/tt123'})?.imdb_url,base.imdb_url);
 assert.equal(publicMediaPicks([base,base],'cinema'),null);
 assert.equal(publicMediaPicks([base],'streaming'),null);
 assert.equal(publicMediaPicks([base], 'cinema')?.length,1);
});
test('Cinema recommendation requires verified matching film and upcoming play time, never stale or old programme',()=>{
 assert.equal(verifyCinemaPick(cinema,program,now)?.shows?.[0].cinema,'Liliom');
 assert.equal(verifyCinemaPick(cinema,{...program,status:'stale'},now),null);
 assert.equal(verifyCinemaPick(cinema,{...program,films:[{...program.films[0],title:'Wrong title'}]},now),null);
 assert.equal(verifyCinemaPick(cinema,program,new Date('2026-12-25T18:31:00Z')),null);
 assert.equal(upcomingShows([{cinema:'Liliom',time:'08:00'},{cinema:'Liliom',time:'09:30'}],'2026-12-24',now).length,1);
});
test('Streaming requires fresh confirmed feed entry and verified matching current subscription at selected provider',()=>{
 assert.equal(verifyStreamingPick(stream,feed,catalog,now)?.href,'https://www.netflix.com/title/1');
 assert.equal(verifyStreamingPick(stream,{...feed,days:[{...feed.days[0],status:'stale'}]},catalog,now),null);
 assert.equal(verifyStreamingPick(stream,{...feed,titles:[]},catalog,now),null);
 assert.equal(verifyStreamingPick(stream,feed,{...catalog,status:'stale'},now),null);
 assert.equal(verifyStreamingPick(stream,feed,{...catalog,services:[{service:'netflix',status:'purchase'}]},now),null);
 assert.equal(verifyStreamingPick(stream,feed,{...catalog,services:[{service:'disney',status:'subscription'}]},now),null);
 assert.equal(verifyStreamingPick(stream,feed,{...catalog,id:'ts456'},now),null);
 assert.equal(verifyStreamingPick(stream,feed,{...catalog,year:2025},now),null);
 assert.equal(verifyStreamingPick(stream,feed,{...catalog,checkedAt:'2026-12-24T08:01:00Z',rating:{source:'IMDb',value:7.6}},new Date('2026-12-24T08:03:00Z')),null);
});
test('watchlist only signals exact identity or matching title and year; no inferred watched history',()=>{
 const entry:WatchlistEntry={source:'streaming',provider:'netflix',type:'series',key:'streaming:netflix:series:ts123',id:'ts123',title:'Testserie',url:'https://www.netflix.com/title/1',year:2026};
 assert.equal(savedPick(stream,[entry]),true);
 assert.equal(savedPick(stream,[{...entry,id:'ts3',year:2025}]),false);
 assert.equal(watchedPick(stream,[entry]),false);
 assert.equal(watchedPick(stream,[{...entry,watched:true} as WatchlistEntry]),true);
});
test('Both independent Top 3 cards integrated without changing standard lists or watchlist operations',async()=>{
 const {readFile}=await import('node:fs/promises');
 const [cinemaCode,streamingCode,card]=await Promise.all(['../components/CinemaSection.tsx','../components/StreamingSection.tsx','../components/MediaTopPicks.tsx'].map(p=>readFile(new URL(p,import.meta.url),'utf8')));
 assert.match(cinemaCode,/<MediaTopPicks kind="cinema"/);assert.match(cinemaCode,/displayCandidates\.map/);assert.match(cinemaCode,/<MediaBookmarkButton/);
 assert.match(streamingCode,/<MediaTopPicks kind="streaming"/);assert.match(streamingCode,/displayTitles\.filter/);assert.match(streamingCode,/<MediaBookmarkButton/);
 assert.match(card,/IMDb ab 7,8/);assert.match(card,/\/api\/watchlist\/details\?id=/);assert.doesNotMatch(card,/method:'POST'|watchlist\.toggle|watchlist\.complete/);
});
test('Personal recommendations and regular programme are mutually exclusive views; standard controls remain available',async()=>{
 const {readFile}=await import('node:fs/promises');
 const [cinema,streaming,controls,swimming]=await Promise.all(['../components/CinemaSection.tsx','../components/StreamingSection.tsx','../components/MediaViewSwitch.tsx','../components/SwimmingSection.tsx'].map(p=>readFile(new URL(p,import.meta.url),'utf8')));
 assert.match(controls,/>Top 3<\/button>/);assert.match(controls,/>Alle Titel<\/button>/);
 for(const code of [cinema,streaming]){assert.match(code,/if\(view==='top'\)return /);assert.match(code,/view!=='all'/);assert.match(code,/<MediaViewSwitch /);}
 assert.match(cinema,/<DayPicker /);assert.match(swimming,/<DayPicker /);
 assert.match(streaming,/<GoodbyeSection /);
});
test('Prime pick requires confirmed subscription and a matching new-title entry',()=>{
 const watchUrl='https://watch.amazon.de/detail?gti=amzn1.dv.gti.703af90d-c136-4eb5-9a94-d7acab4afa63';
 const p=publicMediaPick({...stream,provider:'prime'})!;
 assert.equal(p.provider,'prime');
 const t:StreamingTitle={...title,provider:'prime',watchUrl};
 const f:StreamingOverview={...feed,provider:'prime',titles:[t],days:[{...feed.days[0],titles:[t]}]};
 const c:CatalogResult={...catalog,services:[{service:'prime',status:'subscription',url:watchUrl}]};
 assert.equal(verifyStreamingPick(p,f,c,now)?.href,watchUrl);
 assert.equal(verifyStreamingPick(p,f,{...c,services:[{service:'prime',status:'purchase',url:watchUrl}]},now),null);
 assert.equal(verifyStreamingPick(p,feed,c,now),null);
});
