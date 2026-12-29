import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeOffers,validCatalogTarget,watchlistCatalogTarget,savedMediaAvailability,matchesAvailabilityFilter} from '../lib/watchlist-availability.ts';
import type {CatalogResult} from '../lib/watchlist-catalog.ts';
import {addRecommendedSeries,recommendedSeries} from '../lib/recommended-series.ts';
import {readWatchlist} from '../lib/media-watchlist.ts';

test('watchlist filter hides only confirmed unavailable titles, preserving unknown and stale results',()=>{
 const entry=recommendedSeries[0];
 const missing:CatalogResult={status:'ok',checkedAt:'2026-11-29T12:00:00Z',attemptedAt:'2026-11-29T12:00:00Z',services:summarizeOffers([])};
 assert.equal(savedMediaAvailability(entry,missing,null),'unavailable');
 assert.equal(matchesAvailabilityFilter('unavailable','available'),false);
 assert.equal(matchesAvailabilityFilter('unavailable','all'),true);
 assert.equal(matchesAvailabilityFilter('unavailable','unavailable'),true);
 for(const catalog of [null,undefined,{...missing,status:'error' as const},{...missing,status:'stale' as const},{...missing,services:[]}]){
  const status=savedMediaAvailability(entry,catalog,null);
  assert.equal(status,'unknown');
  assert.equal(matchesAvailabilityFilter(status,'available'),true);
  assert.equal(matchesAvailabilityFilter(status,'unavailable'),false);
 }
 for(const monetizationType of ['FLATRATE','BUY','RENT']){
  const found={...missing,services:summarizeOffers([{package:{shortName:'nfx'},monetizationType}])};
  assert.equal(savedMediaAvailability(entry,found,null),'available');
 }
});

test('cinema titles remain saved and are hidden only after a complete week confirms no screenings',()=>{
 const entry={key:'cinema:123',id:'123',title:'Test',source:'cinema' as const,type:'movie' as const,url:'https://www.kino-zeit.de/film-kritiken-trailer/test'};
 assert.equal(savedMediaAvailability(entry,null,null),'unknown');
 assert.equal(savedMediaAvailability(entry,null,{active:new Set(),complete:false}),'unknown');
 assert.equal(savedMediaAvailability(entry,null,{active:new Set(),complete:true}),'unavailable');
 assert.equal(savedMediaAvailability(entry,null,{active:new Set([entry.key]),complete:false}),'available');
 assert.equal(watchlistCatalogTarget(entry),undefined);
});

test('watchlist availability checks a validated JustWatch path or id, never a provider URL',()=>{
 assert.equal(watchlistCatalogTarget(recommendedSeries[0]),'/de/Serie/A-Million-Little-Things');
 assert.equal(watchlistCatalogTarget({...recommendedSeries[0],url:'https://www.netflix.com/title/123'}),'ts83050');
 assert.equal(watchlistCatalogTarget({...recommendedSeries[0],id:'bad',url:'https://example.com/de/Serie/Test'}),undefined);
});

test('subscription offers take priority over purchases; external add-ons do not count',()=>{
 const result=summarizeOffers([
  {package:{shortName:'etv'},monetizationType:'BUY',standardWebURL:'https://www.magenta.tv/serie/test'},
  {package:{shortName:'mag'},monetizationType:'FLATRATE',standardWebURL:'https://www.magenta.tv/serie/test'},
  {package:{shortName:'atp'},monetizationType:'FLATRATE'},
  {package:{shortName:'nfa'},monetizationType:'FLATRATE',standardWebURL:'https://www.netflix.com/title/123'},
 ]);
 assert.equal(result.find(x=>x.service==='magenta')?.status,'subscription');
 assert.equal(result.find(x=>x.service==='netflix')?.status,'subscription');
 assert.equal(result.find(x=>x.service==='disney')?.status,'unavailable');
 assert.equal(summarizeOffers([{package:{shortName:'etv'},monetizationType:'BUY'}])[1].status,'purchase');
});
test('unsafe provider links are discarded and catalog targets are bounded',()=>{
 const result=summarizeOffers([{package:{shortName:'nfx'},monetizationType:'FLATRATE',standardWebURL:'javascript:alert(1)'}]);
 assert.equal(result[0].url,undefined);
 assert.ok(validCatalogTarget('/de/Serie/Parenthood'));
 assert.ok(validCatalogTarget('ts21428'));
 assert.ok(!validCatalogTarget('https://example.com/'));
 assert.ok(!validCatalogTarget('/de/Serie/test?redirect=https://example.com'));
});
test('all nine recommendations survive persistence and do not duplicate an existing bookmark',()=>{
 assert.equal(recommendedSeries.length,9);
 assert.deepEqual(readWatchlist(JSON.stringify(recommendedSeries)),recommendedSeries);
 const existing={...recommendedSeries[0],key:'streaming:disney:series:'+recommendedSeries[0].id,provider:'disney' as const};
 const merged=addRecommendedSeries([existing]);
 assert.equal(merged.length,9);
 assert.equal(merged[0],existing);
 assert.equal(merged.filter(entry=>entry.id===existing.id).length,1);
});
test('Prime distinguishes subscription, purchase and unrelated add-on channels',()=>{
 const included={package:{shortName:'amp'},monetizationType:'FLATRATE'};
 const purchase={package:{shortName:'amz'},monetizationType:'RENT'};
 const channel={package:{shortName:'atp'},monetizationType:'FLATRATE'};
 const status=(offers:Parameters<typeof summarizeOffers>[0])=>summarizeOffers(offers).find(s=>s.service==='prime')?.status;
 assert.equal(status([purchase,included]),'subscription');
 assert.equal(status([purchase]),'purchase');
 assert.equal(status([channel]),'unavailable');
});
