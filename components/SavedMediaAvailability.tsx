'use client';
import {useEffect,useRef,useState} from 'react';
import {myServices,validCatalogTarget} from '../lib/watchlist-availability';
import type {CatalogResult} from '../lib/watchlist-catalog';
import type {WatchlistEntry} from '../lib/media-watchlist';

export default function SavedMediaAvailability({entry,refreshVersion=0,catalog}:{entry:WatchlistEntry;refreshVersion?:number;catalog?:CatalogResult|null}){
 const targetElement=useRef<HTMLDivElement>(null);
 const [near,setNear]=useState(false);
 useEffect(()=>{
  const target=targetElement.current;if(!target||typeof IntersectionObserver==='undefined'){setNear(true);return;}
  const observer=new IntersectionObserver(items=>{if(items.some(item=>item.isIntersecting)){setNear(true);observer.disconnect();}},{rootMargin:'160px'});
  observer.observe(target);return ()=>observer.disconnect();
 },[]);
 const [loadedData,setData]=useState<CatalogResult|null>(null);
 const data=catalog===undefined?loadedData:catalog;
 const [error,setError]=useState(false);
 const [loading,setLoading]=useState(false);
 useEffect(()=>{
  if(!near||catalog!==undefined)return;
  const controller=new AbortController();
  let path='';
  try{const url=new URL(entry.url);if(url.origin==='https://www.justwatch.com')path=url.pathname;}catch{}
  const target=validCatalogTarget(path)?'path='+encodeURIComponent(path):/^t[ms]\d+$/.test(entry.id)?'id='+encodeURIComponent(entry.id):null;
  if(!target){setError(true);return;}
  async function load(){
   setLoading(true);
   try{
    const response=await fetch('/api/watchlist/details?'+target,{signal:controller.signal});
    if(!response.ok)throw Error();
    const next=await response.json() as CatalogResult;
    if(!controller.signal.aborted){setData(next);setError(next.status!=='ok');}
   }catch{if(!controller.signal.aborted)setError(true);}
   finally{if(!controller.signal.aborted)setLoading(false);}
  }
  void load();
  function focus(){if(!document.hidden)void load();}
  window.addEventListener('focus',focus);
  const timer=setInterval(focus,4*60*60*1000);
  return ()=>{controller.abort();clearInterval(timer);window.removeEventListener('focus',focus);};
 },[entry.id,entry.url,refreshVersion,near,catalog]);
 return <div ref={targetElement} className="saved-availability">
  <p className="saved-availability-title">Deine Streamingdienste</p>
  <div className="saved-service-list">{(Object.keys(myServices) as Array<keyof typeof myServices>).map(service=>{
   const offer=data?.services?.find(item=>item.service===service);
   const status=offer?.status;
   const label=status==='subscription'?'Im Abo':status==='purchase'?'Nur Kauf / Leihe':status==='unavailable'?'Nicht verfügbar':loading?'Wird geprüft …':'Unbekannt';
   const content=<><strong>{myServices[service]}</strong><span>{label}</span></>;
   return offer?.url?<a className={'saved-service '+status} key={service} href={offer.url} target="_blank" rel="noopener noreferrer">{content}</a>
    :<div className={'saved-service '+(status||'unknown')} key={service}>{content}</div>;
  })}</div>
  <p className="saved-availability-note" role="status" title={error?'Aktualisierung fehlgeschlagen. Der letzte geprüfte Stand bleibt sichtbar.':'Streaming-Verfügbarkeit in Deutschland'}>{error?'Aktuell nicht prüfbar. ':''}{data?.checkedAt?(data.status==='stale'?'Letzter Stand: ':'Geprüft: ')+new Date(data.checkedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):loading?'Verfügbarkeit wird geprüft.':'Verfügbarkeit derzeit unbekannt.'} · Deutschland</p>

 </div>;
}
