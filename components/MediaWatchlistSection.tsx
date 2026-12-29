'use client';

import {useEffect,useMemo,useState} from 'react';
import {Bookmark} from 'lucide-react';
import SavedMediaCard from './SavedMediaCard';
import {cinemaWeek,currentCinemaBookings} from '../lib/media-watchlist';
import type {Program} from '../lib/cinema';
import type {MediaWatchlist} from './useMediaWatchlist';
import {passesMediaYear} from '../lib/cinema-display';
import {matchesAvailabilityFilter,savedMediaAvailability,type AvailabilityFilter} from '../lib/watchlist-availability';
import {useWatchlistAvailability} from './useWatchlistAvailability';

export default function MediaWatchlistSection({watchlist,refreshVersion,openCinema}:{watchlist:MediaWatchlist;refreshVersion:number;openCinema:()=>void}){
 useEffect(()=>{watchlist.refresh();},[refreshVersion,watchlist.refresh]);
 const [programs,setPrograms]=useState<Program[]|null>(null);
 const [refresh,setRefresh]=useState(0);
 const [filter,setFilter]=useState<AvailabilityFilter>('available');
 const hasCinema=watchlist.entries.some(entry=>entry.source==='cinema');
 const {remove}=watchlist;
 const {catalogs,pending}=useWatchlistAvailability(watchlist.entries,refreshVersion,watchlist.complete);

 useEffect(()=>{
  if(!hasCinema)return;
  const timer=setInterval(()=>{if(!document.hidden)setRefresh(value=>value+1);},900_000);
  return ()=>clearInterval(timer);
 },[hasCinema]);

 useEffect(()=>{
  if(!hasCinema)return;
  const controller=new AbortController();
  setPrograms(null);
  const dates=cinemaWeek();
  void (async()=>{
   const loaded:Program[]=[];
   for(let start=0;start<dates.length;start+=3){
    const batch=dates.slice(start,start+3);
    const results=await Promise.allSettled(batch.map(async date=>{
     const response=await fetch('/api/cinema?date='+date,{signal:controller.signal});
     if(!response.ok)throw Error('Programm nicht verfügbar');
     return await response.json() as Program;
    }));
    if(controller.signal.aborted)return;
    for(const result of results)if(result.status==='fulfilled')loaded.push(result.value);
   }
   setPrograms(loaded);
  })();
  return ()=>controller.abort();
 },[hasCinema,refreshVersion,refresh]);

 const availability=useMemo(()=>programs===null?null:currentCinemaBookings(programs),[programs]);
 const eligible=watchlist.entries.filter(entry=>passesMediaYear(catalogs[entry.key]?.year??entry.year));
 const unavailable=eligible.filter(entry=>savedMediaAvailability(entry,catalogs[entry.key],availability)==='unavailable').length;
 const entries=eligible.filter(entry=>matchesAvailabilityFilter(savedMediaAvailability(entry,catalogs[entry.key],availability),filter));

 return <section className="cinema-section" aria-labelledby="media-watchlist-title">
  <div className="section-top"><h2 id="media-watchlist-title">Gemerkt</h2><Bookmark size={26} aria-hidden="true"/></div>
  <p className="cinema-note" role="status">{watchlist.error?'Synchronisierung pausiert · lokale Kopie':watchlist.pending?`${watchlist.pending} Änderungen werden synchronisiert …`:watchlist.lastSyncedAt?'Gemeinsame Merkliste · auf deinen Geräten synchronisiert':'Gemeinsame Merkliste wird geladen …'}</p>
  <div className="cinema-filters"><select value={filter} onChange={event=>setFilter(event.target.value as AvailabilityFilter)} aria-label="Gemerkte Titel nach Verfügbarkeit filtern">
   <option value="available">Aktuell verfügbar</option><option value="all">Alle Titel</option><option value="unavailable">Nicht verfügbar ({unavailable})</option>
  </select></div>
  <p className="cinema-note" role="status">Ab Erscheinungsjahr 2006 · Verfügbarkeit bei Netflix, MagentaTV, Disney+, Prime Video oder im Kino{pending>0?` · ${pending} Titel werden geprüft …`:''}{filter==='available'&&unavailable>0?` · ${unavailable} nicht verfügbare Titel ausgeblendet`:''}</p>
  {hasCinema&&programs===null&&<p className="cinema-note" role="status">Kinoprogramm wird geprüft …</p>}
  {hasCinema&&availability&&!availability.complete&&<p className="cinema-note" role="status">Kinoprogramm teilweise nicht verfügbar. Gemerkte Titel bleiben erhalten.</p>}
  {watchlist.ready&&entries.length===0&&<p className="empty">{watchlist.entries.length?'Keine gemerkten Titel für diesen Filter.':'Noch keine gemerkten Titel.'}</p>}
  <div className="film-grid media-watchlist-grid">
   {entries.map(entry=><SavedMediaCard key={entry.key} entry={entry}
    date={entry.source==='cinema'?programs?.find(program=>program.films.some(film=>film.id===entry.id))?.date:undefined}
    catalog={catalogs[entry.key]??null} availability={savedMediaAvailability(entry,catalogs[entry.key],availability)} refreshVersion={refreshVersion} complete={watchlist.complete} remove={remove} openCinema={openCinema}/>)}
  </div>
 </section>;
}
