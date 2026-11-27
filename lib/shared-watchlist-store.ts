import {get,head,put,BlobNotFoundError,BlobPreconditionFailedError} from '@vercel/blob';
import {emptySharedWatchlist,applyWatchlistOperations,type SharedWatchlist,type WatchlistOperation} from './shared-watchlist.ts';
import {readWatchlist} from './media-watchlist.ts';

export const SHARED_WATCHLIST_PATH='freizeitblick/media-watchlist-v2.json';
export type StoredWatchlist={state:SharedWatchlist;etag?:string};
export type WatchlistStore={read:()=>Promise<StoredWatchlist>;write:(state:SharedWatchlist,etag?:string)=>Promise<void>};
class ConcurrentWrite extends Error{}
const blobStore:WatchlistStore={
 async read(){
  if(!process.env.BLOB_READ_WRITE_TOKEN)throw Error('Zentraler Speicher nicht eingerichtet.');
  // Compressed GET responses can have weak HTTP ETags. Read the strong storage
  // ETag first, so conditional writes use the object version rather than the encoding.
  // Reading metadata BEFORE the body is essential: a concurrent update then fails CAS.
  let metadata;
  try{metadata=await head(SHARED_WATCHLIST_PATH,{abortSignal:AbortSignal.timeout(10000)});}
  catch(error){if(error instanceof BlobNotFoundError)return {state:emptySharedWatchlist()};throw error;}
  const result=await get(SHARED_WATCHLIST_PATH,{access:'private',useCache:false,abortSignal:AbortSignal.timeout(10000)});
  if(!result)return {state:emptySharedWatchlist()};
  if(result.statusCode!==200)throw Error('Merkliste konnte nicht gelesen werden.');
  const raw=await new Response(result.stream).json();
  if(raw?.version!==1||!Number.isSafeInteger(raw.revision)||!Array.isArray(raw.entries)||!Array.isArray(raw.deletedKeys)||!Array.isArray(raw.appliedOperations)||!Array.isArray(raw.recommendationBatches))throw Error('Gespeicherte Merkliste nicht lesbar.');
  const entries=readWatchlist(JSON.stringify(raw.entries));
  if(entries.length!==raw.entries.length)throw Error('Gespeicherte Merkliste enthält ungültige Titel.');
  return {state:{...raw,entries} as SharedWatchlist,etag:metadata.etag};
 },
 async write(state,etag){
  try{
   await put(SHARED_WATCHLIST_PATH,JSON.stringify(state),{access:'private',abortSignal:AbortSignal.timeout(10000),addRandomSuffix:false,contentType:'application/json',allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{}),cacheControlMaxAge:0});
  }catch(error){
   if(error instanceof BlobPreconditionFailedError||error instanceof Error&&/already exists/i.test(error.message))throw new ConcurrentWrite();
   throw error;
  }
 }
};
export async function updateSharedWatchlist(operations:WatchlistOperation[],store:WatchlistStore=blobStore){
 for(let attempt=0;attempt<3;attempt++){
  const current=await store.read();
  const next=applyWatchlistOperations(current.state,operations);
  if(next===current.state)return current.state;
  try{await store.write(next,current.etag);return next;}
  catch(error){if(!(error instanceof ConcurrentWrite||error instanceof BlobPreconditionFailedError))throw error;}
 }
 throw Error('Gleichzeitige Änderung. Bitte erneut versuchen.');
}
export async function readSharedWatchlist(){return (await blobStore.read()).state;}
