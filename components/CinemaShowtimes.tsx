'use client';
import {useEffect,useRef,useState} from 'react';
import {X,ArrowUpRight} from 'lucide-react';
import type {CinemaFilm,CinemaName} from '../lib/cinema';
const cinemas:CinemaName[]=['Liliom','CinemaxX','CineStar','Thalia'];
export default function CinemaShowtimes({film,date,cinema}:{film:CinemaFilm;date:string;cinema:string}){
 const [open,setOpen]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const selected=cinemas.filter(name=>(cinema==='all'||name===cinema)&&film.shows.some(show=>show.cinema===name));
 const count=film.shows.filter(show=>cinema==='all'||show.cinema===cinema).length;
 useEffect(()=>{const target=dialog.current;if(!target)return;if(open&&!target.open)target.showModal();if(!open&&target.open)target.close();},[open]);
 return <div className="compact-cinema-times">
  <div className="compact-showtime-preview">{selected.slice(0,3).map(name=><div key={name}><strong>{name}</strong><span>{film.shows.filter(show=>show.cinema===name).sort((a,b)=>a.time.localeCompare(b.time)).slice(0,3).map(show=>show.time).join(' · ')}</span></div>)}</div>
  <button type="button" onClick={()=>setOpen(true)} aria-label={'Alle Spielzeiten für '+film.title}>Alle {count} Spielzeiten <ArrowUpRight size={12}/></button>
  <dialog ref={dialog} className="saved-trailer-dialog cinema-times-dialog" aria-label={'Spielzeiten für '+film.title} onCancel={()=>setOpen(false)} onClose={()=>setOpen(false)} onClick={event=>{if(event.target===event.currentTarget)setOpen(false);}}>
   <div className="saved-trailer-dialog-heading"><h3>{film.title} · Spielzeiten</h3><button type="button" aria-label="Spielzeiten schließen" onClick={()=>setOpen(false)}><X size={20}/></button></div>
   <p>{new Date(date+'T12:00:00Z').toLocaleDateString('de-DE',{weekday:'long',day:'2-digit',month:'2-digit',timeZone:'Europe/Berlin'})}</p>
   <div className="showtimes">{selected.map(name=><div className="showtime-row" key={name}><span>{name}</span><div>{film.shows.filter(show=>show.cinema===name).sort((a,b)=>a.time.localeCompare(b.time)).map(show=><time key={show.time+(show.version||'')} dateTime={date+'T'+show.time} title={show.version}>{show.time}{show.version&&<small>{show.version}</small>}</time>)}</div></div>)}</div>
   <a href={film.detailUrl} target="_blank" rel="noopener noreferrer">Film bei kino-zeit.de <ArrowUpRight size={12}/></a>
  </dialog>
 </div>;
}
