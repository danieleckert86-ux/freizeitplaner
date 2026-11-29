'use client';

import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,X} from 'lucide-react';
import {providerNames,type MediaRating,type WatchlistEntry} from '../lib/media-watchlist';
import {loadSavedDetails} from '../lib/watchlist-metadata';
import type {MediaWatchlist} from './useMediaWatchlist';
import SavedMediaAvailability from './SavedMediaAvailability';
import MediaTrailerButton from './MediaTrailerButton';
import {passesMediaYear} from '../lib/cinema-display';
import type {CatalogResult} from '../lib/watchlist-catalog';
import type {MediaAvailability} from '../lib/watchlist-availability';

function SavedRating({rating,loading}:{rating?:MediaRating;loading:boolean}){
 if(!rating)return <span className="rating-missing">{loading?'Bewertung wird geladen …':'Bewertung derzeit nicht verfügbar'}</span>;
 const count=rating.votes===undefined?'Anzahl derzeit nicht verfügbar':rating.votes.toLocaleString('de-DE')+' Bewertungen';
 const value=<><b>{rating.value.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})}</b><span>/ 10<br/>{rating.source}</span></>;
 return <>{rating.url?<a className="mp-rating" href={rating.url} target="_blank" rel="noopener noreferrer">{value}</a>
  :<span className="mp-rating">{value}</span>}<span className="rating-note">{count}</span></>;
}


export default function SavedMediaCard({entry,date,complete,remove,openCinema,refreshVersion=0,catalog,availability}:{
 entry:WatchlistEntry;date?:string;refreshVersion?:number;catalog?:CatalogResult|null;availability?:MediaAvailability;complete:MediaWatchlist['complete'];remove:MediaWatchlist['remove'];openCinema:()=>void;
}){
 const element=useRef<HTMLElement>(null);
 const attempted=useRef(new Set<string>());
 const [near,setNear]=useState(false);
 const [loading,setLoading]=useState(false);
 useEffect(()=>{
  const target=element.current;
  if(!target||typeof IntersectionObserver==='undefined'){setNear(true);return;}
  const observer=new IntersectionObserver(items=>{
   if(items.some(item=>item.isIntersecting)){setNear(true);observer.disconnect();}
  },{rootMargin:'160px'});
  observer.observe(target);
  return ()=>observer.disconnect();
 },[]);

 useEffect(()=>{
  if(!near||(entry.year!==undefined&&entry.rating?.votes!==undefined&&entry.trailer)||(entry.source==='cinema'&&!date)||(entry.source==='streaming'&&entry.provider==='rtl'))return;
  const attempt=date??entry.key;
  if(attempted.current.has(attempt))return;
  attempted.current.add(attempt);
  setLoading(true);
  void loadSavedDetails(entry,date).then(details=>complete(entry.key,details)).catch(()=>{}).finally(()=>setLoading(false));
 },[complete,date,entry,near]);

 if(!passesMediaYear(entry.year))return null;
 return <article ref={element} className="film-card media-watchlist-card">
  <div className="media-watchlist-item">
   {entry.poster&&<img className="film-poster" src={entry.poster} alt="" loading="lazy"/>}
   <div>
    <div className="media-watchlist-labels">
     <span>{entry.source==='cinema'?'Kino':'Streaming'}</span>
     {entry.source==='streaming'&&entry.provider!=='other'&&<span>{providerNames[entry.provider]}</span>}
     <span>{entry.type==='movie'?'Film':'Serie'}</span>
    </div>
    <h3 title={entry.title}>{entry.title}</h3>
    <div className="rating-row"><SavedRating rating={entry.rating} loading={loading}/></div>
   </div>
  </div>
  <p className="saved-media-description" title={entry.description}>{entry.description||'\u00a0'}</p>
  {entry.source==='streaming'?<SavedMediaAvailability entry={entry} refreshVersion={refreshVersion} catalog={catalog}/>:<div className="saved-availability saved-cinema-availability"><p>{availability==='unavailable'?'Aktuell nicht im Kino':'Im Kino gemerkt'}</p><span>{availability==='unavailable'?'Keine Vorstellungen in den nächsten sieben Tagen.':'Aktuelle Spielzeiten findest du im Kinoprogramm.'}</span></div>}
  <MediaTrailerButton title={entry.title} poster={entry.poster} trailer={entry.trailer} year={entry.year}/>
  <div className="media-watchlist-links film-bookmark-footer">
   <div className="film-footer-links">
    {entry.source==='cinema'&&<button type="button" className="media-bookmark" onClick={openCinema}>Kinoprogramm</button>}
    <a href={entry.url} target="_blank" rel="noopener noreferrer">{entry.source==='cinema'?'Filmdetails':entry.provider==='other'?'Streamingdetails':providerNames[entry.provider]+' öffnen'} <ArrowUpRight size={13}/></a>
   </div>
   <button type="button" className="media-bookmark media-remove" aria-label={entry.title+' aus Merkliste entfernen'}
    title="Aus Merkliste entfernen" onClick={()=>remove([entry.key])}><X size={17} aria-hidden="true"/></button>
  </div>
 </article>;
}
