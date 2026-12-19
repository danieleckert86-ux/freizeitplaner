import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectGardenFeed} from '../lib/garden-feed.ts';

const row={source:'Quelle',source_listing_id:'internal',title:'Garten',url:'https://example.org/angebot/45',location:'Augsburg',offer_kind:'lease',area_m2:'220',price_note:'100 € pro Jahr',checked_at:'2026-12-19T10:00:00Z',private_note:'private'};
test('projects only public garden data, normalizes sizes and deduplicates original URLs',()=>{
  const results=projectGardenFeed([row,{...row,url:row.url+'#details'}]);
  assert.deepEqual(results,[{source:'Quelle',title:'Garten',url:row.url,location:'Augsburg',offerKind:'lease',areaM2:220,priceNote:'100 € pro Jahr',checkedAt:'2026-12-19T10:00:00.000Z'}]);
});
test('keeps empty data empty, drops malformed or untrusted link rows, preserves unknowns',()=>{
  assert.deepEqual(projectGardenFeed([]),[]);
  assert.deepEqual(projectGardenFeed([null,{...row,url:'javascript:abc'},{...row,url:'https://secret:x@example.org/45'},{...row,url:'https://example.org/'},{...row,offer_kind:'land'},{...row,checked_at:'unknown'}]),[]);
  const [unknown]=projectGardenFeed([{...row,offer_kind:'unknown',area_m2:null,price_note:null}]);
  assert.equal(unknown.areaM2,null);
  assert.equal(unknown.priceNote,null);
});
