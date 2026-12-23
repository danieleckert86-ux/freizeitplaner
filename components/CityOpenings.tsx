'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight,Store,MapPin,RefreshCw,AlertCircle} from 'lucide-react';
import {newestOpeningsFirst} from '../lib/city-openings';
import {openingChange} from '../lib/openings-change';
import type {Overview,Item} from '../lib/sources';
const sourceUrl='https://www.augsburg-city.de/shoppen-geniessen/neu-in-der-city/';
function stamp(s:string){return new Date(s).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});}
function OpeningCard({item}:{item:Item}){
 const [imageFailed,setImageFailed]=useState(false);
 return <article className="event-card">
  <a className="event-cover" href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
   {item.image&&!imageFailed?<img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setImageFailed(true)}/>:<Store size={42}/>}
   {item.month&&<span className="event-date">{item.month}</span>}
  </a>
  <div className="event-copy"><span className="eyebrow">{item.category||'Entdeckung'}</span><h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>{item.location&&<p className="event-location"><MapPin size={13}/>{item.location}</p>}</div>
  <div className="event-card-footer"><span>Augsburg City</span><a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={'Details zu '+item.title}>Details <ArrowUpRight size={14}/></a></div>
 </article>;
}
export default function CityOpenings({source,loading}:{source?:Overview;loading:boolean}){
 useEffect(()=>{if(source&&!loading){try{openingChange(window.localStorage,source,new Date(),true);}catch{}}},[source,loading]);
 const items=newestOpeningsFirst(source?.items??[]);
 return <section className="event-highlights city-openings" aria-labelledby="openings-title">
  <div className="section-top"><div><span className="eyebrow">Augsburg City</span><h2 id="openings-title">Neu in Augsburg.</h2></div><a className="textlink" href={sourceUrl} target="_blank" rel="noopener noreferrer">Zur Quelle <ArrowUpRight size={16}/></a></div>
  {source&&<p className="event-count">{source.items.length} Orte{source.checkedAt?' · '+(source.status==='ok'?'Stand ':'Letzter erfolgreicher Abruf ')+stamp(source.checkedAt):''}</p>}
  {loading&&!source&&<div className="loading-panel" role="status"><RefreshCw className="spin" size={20}/> Neueröffnungen werden geladen …</div>}
  {source&&source.status!=='ok'&&<p className="event-warning"><AlertCircle size={15}/><span>{source.status==='stale'?'Gespeicherter Stand – die Quelle ist aktuell nicht erreichbar.':'Die Quelle ist aktuell nicht abrufbar.'}{source.error?' '+source.error:''}</span></p>}
  <div className="event-grid">{items.slice(0,6).map(item=><OpeningCard key={item.id+'-'+(item.image||'')} item={item}/>)}</div>
  {source&&source.items.length>6&&<details className="event-source-status"><summary>Ältere Neueröffnungen · {source.items.length-6} Orte</summary><div className="event-grid">{items.slice(6).map(item=><OpeningCard key={item.id+'-'+(item.image||'')} item={item}/>)}</div></details>}
  {source&&!source.items.length&&<p className="empty">{source.status==='error'?'Die Übersicht konnte nicht geladen werden. Bitte öffne die Originalquelle.':'Aktuell sind keine Neueröffnungen in der abgerufenen Übersicht vorhanden.'}</p>}
 </section>;
}
