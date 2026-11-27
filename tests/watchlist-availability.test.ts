import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeOffers,validCatalogTarget} from '../lib/watchlist-availability.ts';
import {addRecommendedSeries,recommendedSeries} from '../lib/recommended-series.ts';
import {readWatchlist} from '../lib/media-watchlist.ts';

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
