import test from 'node:test';
import assert from 'node:assert/strict';
import {newestOpeningsFirst} from '../lib/city-openings.ts';
import {mediaRating,readWatchlist,type WatchlistEntry} from '../lib/media-watchlist.ts';
import {applyWatchlistOperations,emptySharedWatchlist,validateOperations} from '../lib/shared-watchlist.ts';
import {WatchlistSyncClient} from '../lib/watchlist-sync-client.ts';

test('newest openings first inside every month, retaining month order and input',()=>{
 const items=[['VENTI','November 2026'],['60 seconds to napoli','November 2026'],['Old','Oktober 2026'],['New','Oktober 2026']].map(([title,month])=>({id:title,title,url:'https://example.com',month}));
 assert.deepEqual(newestOpeningsFirst(items).map(i=>i.title),['60 seconds to napoli','VENTI','New','Old']);
 assert.equal(items[0].title,'VENTI');
});
test('IMDb and Moviepilot vote counts survive validation and storage',()=>{
 for(const source of ['IMDb','Moviepilot']){
  const rating=mediaRating(7.8,source,'https://example.com',12345)!;
  const item={key:'cinema:1',id:'1',title:'Title',url:'https://example.com',source:'cinema',type:'movie',rating};
  assert.equal(readWatchlist(JSON.stringify([item]))[0].rating?.votes,12345);
  for(const invalid of [-1,0,1.5,'123',Infinity])assert.equal(mediaRating(7.8,source,undefined,invalid)?.votes,undefined);
 }
});
test('old saved ratings gain counts centrally and reach another device',async()=>{
 for(const source of ['IMDb','Moviepilot'] as const){
  const item:WatchlistEntry={key:'cinema:1',id:'1',title:'Title',url:'https://example.com',source:'cinema',type:'movie',rating:{value:7.8,source}};
  let central=applyWatchlistOperations(emptySharedWatchlist(),[{id:'add',type:'add',entry:item}],false);
  const storage=()=>({getItem:()=>null,setItem:()=>{}});
  const transport=async(operations?:Parameters<typeof applyWatchlistOperations>[1])=>{
   if(operations)central=applyWatchlistOperations(central,validateOperations(operations),false);
   return structuredClone(central);
  };
  let n=0;
  const a=new WatchlistSyncClient(storage(),transport,()=>{},()=>String(++n));
  const b=new WatchlistSyncClient(storage(),transport,()=>{},()=>String(++n));
  a.init();b.init();await a.sync();await b.sync();
  a.complete(item.key,{rating:{value:7.9,source,votes:12345}});await a.sync();await b.sync();
  assert.equal(b.entries[0].rating?.votes,12345);
  assert.equal(b.entries[0].rating?.value,7.9);
  assert.equal(b.entries[0].title,item.title);
  assert.equal(b.entries[0].rating?.source,source);
 }
});
