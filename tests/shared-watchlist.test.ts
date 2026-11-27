import test from 'node:test';
import assert from 'node:assert/strict';
import {BlobPreconditionFailedError} from '@vercel/blob';
import {applyWatchlistOperations,emptySharedWatchlist,validateOperations,type SharedWatchlist,type WatchlistOperation} from '../lib/shared-watchlist.ts';
import {updateSharedWatchlist,type WatchlistStore} from '../lib/shared-watchlist-store.ts';
import {WatchlistSyncClient,MIGRATED_KEY,SYNC_OUTBOX_KEY,LEGACY_BACKUP_KEY,type SyncView} from '../lib/watchlist-sync-client.ts';
import {WATCHLIST_KEY,type WatchlistEntry} from '../lib/media-watchlist.ts';

const entry=(id:string):WatchlistEntry=>({key:'streaming:netflix:series:'+id,id,title:'Serie '+id,type:'series',source:'streaming',provider:'netflix',url:'https://www.netflix.com/title/123'});
const op=(id:string,type:'add',item:WatchlistEntry):WatchlistOperation=>({id,type,entry:item});
const bare=():SharedWatchlist=>({...emptySharedWatchlist(),recommendationBatches:['ripple-2026-11-26']});
function storage(initial:Record<string,string>={}){const values=new Map(Object.entries(initial));return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};}

test('old device imports merge without removing titles or reviving central removals',()=>{
 let state=applyWatchlistOperations(bare(),[op('add-a','add',entry('a'))]);
 state=applyWatchlistOperations(state,[{id:'remove-a',type:'remove',keys:[entry('a').key]}]);
 state=applyWatchlistOperations(state,[{id:'import-b',type:'import',entries:[entry('a'),entry('b')]}]);
 assert.deepEqual(state.entries.map(e=>e.id),['b']);
 state=applyWatchlistOperations(state,[op('explicit-readd','add',entry('a'))]);
 assert.deepEqual(state.entries.map(e=>e.id),['a','b']);
});
test('repeated requests are idempotent and metadata does not resurrect removed entries',()=>{
 const change=op('request-1','add',entry('a'));
 const state=applyWatchlistOperations(bare(),[change]);
 assert.equal(applyWatchlistOperations(state,[change]),state);
 const removed=applyWatchlistOperations(state,[{id:'remove',type:'remove',keys:[entry('a').key]}]);
 const completed=applyWatchlistOperations(removed,[{id:'details',type:'complete',key:entry('a').key,details:{year:2020}}]);
 assert.equal(completed.entries.length,0);
});
test('concurrent writes retry against the newer central list rather than replacing it',async()=>{
 let state=bare(),version=0;
 const store:WatchlistStore={read:async()=>({state:structuredClone(state),etag:String(version)}),write:async(next,etag)=>{
  if(etag!==String(version))throw new BlobPreconditionFailedError();
  state=next;version++;
 }};
 await Promise.all([updateSharedWatchlist([op('device-a','add',entry('a'))],store),updateSharedWatchlist([op('device-b','add',entry('b'))],store)]);
 assert.deepEqual(new Set(state.entries.map(e=>e.id)),new Set(['a','b']));
});
test('two devices import once, receive each other’s titles and share removals',async()=>{
 let central=bare();
 const transport=async(ops?:WatchlistOperation[])=>{if(ops)central=applyWatchlistOperations(central,ops);return structuredClone(central);};
 let aView:SyncView|undefined,bView:SyncView|undefined,n=0;
 const aStorage=storage({[WATCHLIST_KEY]:JSON.stringify([entry('a')])});
 const bStorage=storage({[WATCHLIST_KEY]:JSON.stringify([entry('b')])});
 const a=new WatchlistSyncClient(aStorage,transport,v=>{aView=v;},()=>String(++n));
 const b=new WatchlistSyncClient(bStorage,transport,v=>{bView=v;},()=>String(++n));
 a.init();b.init();await a.sync();await b.sync();await a.sync();
 assert.deepEqual(new Set(aView!.entries.map(e=>e.id)),new Set(['a','b']));
 assert.deepEqual(new Set(bView!.entries.map(e=>e.id)),new Set(['a','b']));
 assert.equal(aStorage.getItem(MIGRATED_KEY),'1');
 assert.equal(aStorage.getItem(LEGACY_BACKUP_KEY),JSON.stringify([entry('a')]));
 b.queue({type:'remove',keys:[entry('a').key]});await b.sync();await a.sync();
 assert.deepEqual(aView!.entries.map(e=>e.id),['b']);
 // A third device with an old copy must not undo the central removal.
 const c=new WatchlistSyncClient(storage({[WATCHLIST_KEY]:JSON.stringify([entry('a')])}),transport,()=>{},()=>String(++n));
 c.init();await c.sync();assert.deepEqual(central.entries.map(e=>e.id),['b']);
});
test('offline changes survive a reload, then merge with another device on reconnection',async()=>{
 let central=applyWatchlistOperations(bare(),[op('other-device','add',entry('b'))]);
 const local=storage({[MIGRATED_KEY]:'1',[WATCHLIST_KEY]:JSON.stringify([entry('b')])});
 let latest:SyncView|undefined,n=0;
 const offline=new WatchlistSyncClient(local,async()=>{throw Error('offline');},v=>{latest=v;},()=>String(++n));
 offline.init();offline.queue({type:'add',entry:entry('a')});await offline.sync();
 assert.equal(latest!.pending,1);assert.ok(latest!.error);assert.equal(JSON.parse(local.getItem(SYNC_OUTBOX_KEY)!).length,1);
 const online=new WatchlistSyncClient(local,async ops=>{if(ops)central=applyWatchlistOperations(central,ops);return structuredClone(central);},v=>{latest=v;},()=>String(++n));
 online.init();await online.sync();assert.equal(latest!.pending,0);assert.equal(latest!.error,'');
 assert.deepEqual(new Set(central.entries.map(e=>e.id)),new Set(['a','b']));
});
test('corrupt browser data is not overwritten by an empty central list',async()=>{
 const local=storage({[WATCHLIST_KEY]:'broken-json'});let requested=false;
 const client=new WatchlistSyncClient(local,async()=>{requested=true;return bare();},()=>{});
 client.init();await client.sync();assert.equal(requested,false);assert.equal(local.getItem(WATCHLIST_KEY),'broken-json');
});
test('malformed operations and unsafe links are rejected before writes',()=>{
 assert.throws(()=>validateOperations([{id:'x',type:'add',entry:{...entry('a'),url:'javascript:1'}}]));
 assert.throws(()=>validateOperations([{id:'x',type:'remove',keys:[123]}]));
 assert.deepEqual(validateOperations([{id:'x',type:'complete',key:entry('a').key,details:{rating:{value:8,source:'IMDb'},provider:'other'}}]),[{id:'x',type:'complete',key:entry('a').key,details:{rating:{value:8,source:'IMDb'}}}]);
});
