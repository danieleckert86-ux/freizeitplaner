'use client';
import {eventDateLabel} from '../lib/event-date-label';
import {useState} from 'react';
import {ArrowUpRight,Drama,RefreshCw,AlertCircle} from 'lucide-react';
import {eventPreviewWindow} from '../lib/event-date-filter';
import type {Item,Overview} from '../lib/sources';
function stamp(s:string){return new Date(s).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});}
function ProgramCard({item}:{item:Item}){
 const [failed,setFailed]=useState(false);
 return <article className="event-card"><a className="event-cover" href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">{item.image&&!failed?<img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<Drama size={42}/>}</a><span className="event-date event-date-inline">{eventDateLabel(item.date)}{item.time?' · '+item.time+' Uhr':''}</span><div className="event-copy"><span className="eyebrow">{item.category||'Bühne'}</span><h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3><p className="event-location">Kresslesmühle</p></div><div className="event-card-footer"><span>Originalprogramm</span><a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={'Details zu '+item.title}>Details <ArrowUpRight size={14}/></a></div></article>;
}
export default function VenueProgram({source,loading,period}:{source?:Overview;loading:boolean;period:string}){
 const {start:today,end:until}=eventPreviewWindow();
 const items=source?.items.filter(i=>i.date&&i.date>=today&&i.date<=until&&(period!=='today'||i.date===today))||[];
 return <section className="event-highlights" aria-labelledby="venue-title"><div className="section-top"><div><span className="eyebrow">Kresslesmühle</span><h2 id="venue-title">Auf der Bühne.</h2></div><a className="textlink" href="https://www.kresslesmuehle.de/programm/" target="_blank" rel="noopener noreferrer">Zum Programm <ArrowUpRight size={16}/></a></div>{source&&<p className="event-count">{items.length} Veranstaltungen · nächste 7 Tage{source.checkedAt?' · '+(source.status==='ok'?'Stand ':'Letzter erfolgreicher Abruf ')+stamp(source.checkedAt):''}</p>}{loading&&!source&&<div className="loading-panel"><RefreshCw className="spin"/> Programm wird geladen …</div>}{source?.status!=='ok'&&source&&<p className="event-warning"><AlertCircle size={15}/>{source.status==='stale'?'Gespeichertes Programm – die Quelle ist aktuell nicht erreichbar.':source.error||'Programm aktuell nicht abrufbar.'}</p>}<div className="event-grid">{items.map(i=><ProgramCard key={i.id+'-'+i.image} item={i}/>)}</div>{source&&!items.length&&<p className="empty">Keine Veranstaltungen für diesen Zeitraum im abgerufenen Programm.</p>}</section>;
}
