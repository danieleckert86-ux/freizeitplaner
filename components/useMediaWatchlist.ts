'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {WatchlistSyncClient,type SyncView} from '../lib/watchlist-sync-client';
import type {SharedWatchlist,WatchlistOperation} from '../lib/shared-watchlist';
import type {WatchlistEntry,WatchlistMetadata} from '../lib/media-watchlist';

export function useMediaWatchlist(){
 const [view,setView]=useState<SyncView>({entries:[],ready:false,syncing:false,pending:0,error:'',lastSyncedAt:null});
 const client=useRef<WatchlistSyncClient|null>(null);
 const debounce=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{
  let alive=true;
  const transport=async(operations?:WatchlistOperation[]):Promise<SharedWatchlist>=>{
   const response=await fetch('/api/watchlist',operations?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operations}),cache:'no-store'}:{cache:'no-store'});
   if(!response.ok)throw Error('Merkliste nicht erreichbar.');
   return response.json();
  };
  const instance=new WatchlistSyncClient(localStorage,transport,next=>{if(alive)setView(next);});
  client.current=instance;instance.init();void instance.sync();
  function refresh(){if(!document.hidden)void instance.sync();}
  const timer=setInterval(refresh,20_000);
  window.addEventListener('focus',refresh);
  window.addEventListener('online',refresh);
  window.addEventListener('storage',refresh);
  document.addEventListener('visibilitychange',refresh);
  return ()=>{alive=false;client.current=null;clearInterval(timer);if(debounce.current)clearTimeout(debounce.current);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);window.removeEventListener('storage',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[]);
 const schedule=useCallback(()=>{if(debounce.current)clearTimeout(debounce.current);debounce.current=setTimeout(()=>void client.current?.sync(),150);},[]);
 const toggle=useCallback((entry:WatchlistEntry)=>{
  const current=client.current;if(!current)return;
  current.queue(current.entries.some(item=>item.key===entry.key)?{type:'remove',keys:[entry.key]}:{type:'add',entry});schedule();
 },[schedule]);
 const remove=useCallback((keys:string[])=>{
  if(!client.current?.entries.some(entry=>keys.includes(entry.key)))return;
  client.current.queue({type:'remove',keys});schedule();
 },[schedule]);
 const complete=useCallback((key:string,details:WatchlistMetadata)=>{client.current?.complete(key,details);schedule();},[schedule]);
 const refresh=useCallback(()=>void client.current?.sync(),[]);
 return {...view,toggle,remove,complete,refresh};
}

export type MediaWatchlist=ReturnType<typeof useMediaWatchlist>;
