'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight,CalendarDays,Flame,MapPin,RefreshCw,Waves} from 'lucide-react';
import type {PoolResult} from '../lib/swimming';
import {poolPhotos,saunaPhoto} from '../lib/swimming-photos';
import {displayPoolHours} from '../lib/swimming-display';
import {eventDays,eventPreviewWindow} from '../lib/event-date-filter';
type Overview={date:string;pools:PoolResult[]};
function dateLabel(value:string){return new Date(value+'T12:00:00Z').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'});}
function stamp(value:string){return new Date(value).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});}
function PoolCard({pool,date,sauna=false}:{pool:PoolResult;date:string;sauna?:boolean}){
 const photo=sauna?saunaPhoto:poolPhotos[pool.id];const [photoFailed,setPhotoFailed]=useState(false);
 const data=pool.data;const selection=displayPoolHours(data,date,sauna);const hours=selection.value;
 const weekly=sauna?data?.saunaWeekly:data?.weekly;const name=sauna?'Sauna im Alten Stadtbad':pool.name;
 const notes=[...(sauna?['Dienstags Damensauna.']:[]),...(!sauna&&data?.earlySwimming?[data.earlySwimming]:[]),...(!sauna&&data?.season?[data.season+' Konkrete Saisontermine nur laut Stadt.']:[]),...(data?.notices||[])];
 return <article className="swim-card">
  <div className="swim-cover">{!photoFailed?<img src={photo.src} alt={photo.alt} style={{objectPosition:photo.position}} loading="lazy" onError={()=>setPhotoFailed(true)}/>:<Waves size={36}/>}<span className="swim-kind">{sauna?<Flame size={14}/>:<Waves size={14}/>} {sauna?'Sauna':pool.kind}</span></div>
  {!photoFailed&&<a className="swim-photo-credit" href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">Foto: {photo.credit}</a>}
  <div className="swim-copy"><h3>{name}</h3><p className="swim-address"><MapPin size={13}/>{pool.address}</p>
   <div className={'swim-hours '+(selection.basis==='unknown'?'is-unknown':hours&&/geschlossen/i.test(hours)?'is-closed':'')}><span>{dateLabel(date)} · {selection.basis==='dated'?'Datierte Quellenangabe':selection.basis==='regular'?'Regulärer Wochenplan':'Nicht bestätigt'}</span><strong>{hours||'Keine Öffnungszeit veröffentlicht'}</strong><small>{selection.note||(selection.basis==='unknown'?'Für diesen Tag liegt keine belastbare Zeit vor.':'')}</small></div>
   {pool.status!=='ok'&&<p className="swim-warning" role="status">{pool.status==='stale'?'Gespeicherter Stand · aktuell nicht bestätigt.':'Quelle nicht abrufbar.'} {pool.error}</p>}
   <p className="swim-admission">Letzter Einlass {sauna?'zwei Stunden':'eine Stunde'} vor Schließung.</p>
   <div className="swim-disclosures">
   <div className="swim-week-slot">{!!weekly?.length?<details className="swim-disclosure"><summary><CalendarDays size={15}/> Regulärer Wochenplan</summary><table aria-label={'Reguläre Öffnungszeiten '+name}><tbody>{weekly.map(h=><tr key={h.day}><th scope="row">{h.day}</th><td>{h.value}</td></tr>)}</tbody></table><p className="swim-note">Feiertage, Ferien und Schließungen können abweichen. Datierte Angaben haben Vorrang.</p></details>:<p className="swim-note swim-no-week">Kein regulärer Wochenplan veröffentlicht.</p>}</div>
   <div className="swim-occupancy-slot">{!sauna&&<details className="swim-disclosure"><summary><Waves size={15}/> Schwimmerbahnen & Belegung</summary>{data?.occupancyUrl?<><p className="swim-note">Offizieller Wochenplan mit einzelnen Bahnen und Schul-/Vereinszeiten. Den veröffentlichten Planstand findest du im PDF. Keine Live-Auslastung oder Garantie freier Bahnen.</p><a className="swim-link" href={data.occupancyUrl} target="_blank" rel="noopener noreferrer">Belegungsplan öffnen (PDF) <ArrowUpRight size={14}/></a></>:data?.occupancy?<><p className="swim-note">Während der Freibadsaison: {data.occupancy}</p><p className="swim-note">Keine Live-Auslastung und keine Aussage über die übrigen Bahnen.</p></>:<p className="swim-note">Auf der offiziellen Badseite ist kein bahngenauer Belegungsplan veröffentlicht. Freie Bahnen werden deshalb nicht behauptet.</p>}</details>}</div>
   <div className="swim-notes-slot">{notes.length>0&&<details className="swim-disclosure"><summary>Hinweise ({notes.length})</summary>{notes.map(note=><p key={note} className="swim-warning">{note}</p>)}</details>}</div>
   </div>
  </div>
  <div className="swim-card-footer"><a href={pool.url} target="_blank" rel="noopener noreferrer">Stadt Augsburg <ArrowUpRight size={13}/></a>{pool.checkedAt?<span>Abgerufen {stamp(pool.checkedAt)}{pool.status==='stale'?' · veraltet':''}</span>:<span>Kein erfolgreicher Abruf</span>}</div>
 </article>;
}
export default function SwimmingSection({refreshVersion}:{refreshVersion:number}){
 const [data,setData]=useState<Overview|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[selectedDay,setSelectedDay]=useState('');
 useEffect(()=>{let alive=true;async function refresh(){setLoading(true);setFailed(false);try{const r=await fetch('/api/swimming');if(!r.ok)throw Error();const value=await r.json() as Overview;if(alive)setData(value);}catch{if(alive)setFailed(true);}finally{if(alive)setLoading(false);}}refresh();const timer=setInterval(refresh,15*60*1000);return()=>{alive=false;clearInterval(timer);};},[refreshVersion]);
 const window=eventPreviewWindow();const days=eventDays(window.start,window.end);const date=days.some(d=>d.value===selectedDay)?selectedDay:window.start;const holiday=data?.pools.map(p=>p.data?.holidayUrl).find(Boolean);
 const cards=data?.pools.flatMap(p=>p.id==='stadtbad'?[{pool:p,sauna:false},{pool:p,sauna:true}]:[{pool:p,sauna:false}])||[];
 return <section className="swimming-section"><div className="section-top"><div><span className="eyebrow">Bäder & Sauna</span><h2>Schwimmen in Augsburg</h2></div><span className="event-window">Offizielle Badseiten</span></div><div className="cinema-days event-date-filter" role="group" aria-label="Schwimmtag auswählen">{days.map(d=><button type="button" key={d.value} className={date===d.value?'active':''} aria-pressed={date===d.value} onClick={()=>setSelectedDay(d.value)}>{d.label}</button>)}</div>
  <p className="swim-note">Sonderöffnungen können vom Wochenplan abweichen.</p>
  {loading&&!data&&<div className="loading-panel"><RefreshCw className="spin"/> Öffnungszeiten werden geladen …</div>}
  {failed&&<p className="error" role="alert">Öffnungszeiten konnten nicht aktualisiert werden.{data?' Der bisherige Stand bleibt sichtbar.':''}</p>}
  <div className="swim-grid">{cards.map(c=><PoolCard key={c.pool.id+(c.sauna?'-sauna':'')} {...c} date={date}/>)}</div>
  <details className="event-source-status"><summary>Hinweise zu Öffnungszeiten & Belegung</summary>  <p className="event-footnote">Tageszeiten direkt von der Stadt Augsburg. „Abgerufen“ bezeichnet den tatsächlichen erfolgreichen Abruf der Badseite; gespeicherte Daten erneuern diesen Zeitpunkt nicht. Bahnpläne zeigen regelmäßige Belegungen, keine aktuelle Besucherzahl. Das Freibad heißt Familienbad am Plärrer; das benachbarte Hallenbad Plärrerbad hat keinen öffentlichen Badebetrieb.</p></details>
  {holiday&&<a className="swim-link" href={holiday} target="_blank" rel="noopener noreferrer">Offiziellen Feiertagsplan ansehen <ArrowUpRight size={14}/></a>}
 </section>;
}
