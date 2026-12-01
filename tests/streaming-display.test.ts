import test from 'node:test';
import assert from 'node:assert/strict';
import {newestStreamingFirst} from '../lib/streaming-display.ts';

test('streaming additions appear newest first across months, independently of year and rating',()=>{
 const titles=[
  {id:'older',addedAt:'2026-11-29',year:2026,rating:9},
  {id:'new',addedAt:'2026-12-01',year:2006,rating:6.4},
  {id:'yesterday',addedAt:'2026-11-30',year:2025,rating:8},
 ];
 assert.deepEqual(newestStreamingFirst(titles).map(t=>t.id),['new','yesterday','older']);
 assert.deepEqual(titles.map(t=>t.id),['older','new','yesterday']);
 const next=[...titles,{id:'next',addedAt:'2026-12-02',year:2020,rating:7}];
 assert.equal(newestStreamingFirst(next)[0].id,'next');
});

test('same-day titles remain stable while ratings arrive; invalid or missing dates go last',()=>{
 const titles=[{id:'unknown'},{id:'a',addedAt:'2026-12-01'}, {id:'bad',addedAt:'invalid'}, {id:'b',addedAt:'2026-12-01'}];
 assert.deepEqual(newestStreamingFirst(titles).map(t=>t.id),['a','b','unknown','bad']);
 assert.deepEqual(newestStreamingFirst(titles.map(t=>({...t,rating:8}))).map(t=>t.id),['a','b','unknown','bad']);
});
