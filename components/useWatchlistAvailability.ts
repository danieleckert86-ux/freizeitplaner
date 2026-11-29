'use client';
import {useEffect,useState} from 'react';
import {passesMediaYear} from '../lib/cinema-display';
import {watchlistCatalogTarget} from '../lib/watchlist-availability';
import type {CatalogResult} from '../lib/watchlist-catalog';
import type {WatchlistEntry} from '../lib/media-watchlist';
import type {MediaWatchlist} from './useMediaWatchlist';

export function useWatchlistAvailability(entries:WatchlistEntry[],refreshVersion:number,complete:MediaWatchlist['complete']){
 const [catalogs,setCatalogs]=useState<Record<string,CatalogResult|null>>({});
 const [refresh,setRefresh]=useState(0);
 // Metadata enrichment does not restart the checks for the entire collection.
 const targets=JSON.stringify(entries.flatMap(entry=>{
  const target=passesMediaYear(entry.year)?watchlistCatalogTarget(entry):undefined;
  return target?[[entry.key,target]]:[];
 }));
 useEffect(()=>{
  function refresh(){if(!document.hidden)setRefresh(value=>value+1);}
  window.addEventListener('focus',refresh);
  const timer=setInterval(refresh,4*60*60*1000);
  return ()=>{window.removeEventListener('focus',refresh);clearInterval(timer);};
 },[]);
 useEffect(()=>{
  const controller=new AbortController();
  const items=JSON.parse(targets) as Array<[string,string]>;
  // Reset confirmed results while rechecking; unknown titles remain visible.
  setCatalogs({});
  void (async()=>{
   for(let start=0;start<items.length;start+=3){
    if(controller.signal.aborted)return;
    await Promise.all(items.slice(start,start+3).map(async([key,target])=>{
     try{
      const query=new URLSearchParams(target.startsWith('/')?{path:target}:{id:target});
      const response=await fetch('/api/watchlist/details?'+query,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(25_000)])});
      if(!response.ok)throw Error();
      const result=await response.json() as CatalogResult;
      if(controller.signal.aborted)return;
      setCatalogs(previous=>({...previous,[key]:result}));
      complete(key,{year:result.year,rating:result.rating});
     }catch{if(!controller.signal.aborted)setCatalogs(previous=>({...previous,[key]:null}));}
    }));
   }
  })();
  return ()=>controller.abort();
 },[targets,refreshVersion,refresh,complete]);
 return {catalogs,pending:(JSON.parse(targets) as Array<[string,string]>).filter(([key])=>!(key in catalogs)).length};
}
