'use client';
import {useEffect,useRef,useState} from 'react';
import {Footprints,Bike,Mountain,Snowflake,MapPin,Car,Clock,ArrowUpRight,ArrowLeft,ChevronRight} from 'lucide-react';
import dynamic from 'next/dynamic';
import SectionPicker from './SectionPicker';
import SledStatus from './SledStatus';
import WalkDestinations from './WalkDestinations';
import type {SledOverview} from '../lib/sled-status-types';
import {leisureTours,matchesHikeProfile,type TourKind,type LeisureTour} from '../lib/leisure-tours';
import {berlinHikeMonth,hikeSeason} from '../lib/hike-seasons';
const TourRoute=dynamic(()=>import('./TourRoute'),{ssr:false,loading:()=> <p>Routenansicht wird geladen …</p>});
const kinds=[{id:'walk',label:'Spazieren',icon:Footprints},{id:'bike',label:'Radfahren',icon:Bike},{id:'hike',label:'Wandern',icon:Mountain},{id:'sled',label:'Rodeln',icon:Snowflake}] as const;
const time=(n:number)=>`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')} h`;
function Stats({tour:t}:{tour:LeisureTour}){return <div className="tour-stats">{t.distance!==undefined?<strong>{t.distance.toLocaleString('de-DE')} km{t.kind==='sled'?' Abfahrt':''}</strong>:<span>Länge nicht angegeben</span>}<span><Clock size={16}/>{t.ascentLabel||`${t.estimatedTime?'ca. ':''}${time(t.minutes)}${t.kind==='sled'?' Aufstieg':''}`}</span>{t.uphill!==undefined&&<span>{t.kind==='sled'?'↘':'↑'} {t.uphill} m</span>}</div>;}
function TourPhoto({tour:t,detail=false}:{tour:LeisureTour;detail?:boolean}){return <figure className={'tour-photo'+(detail?' tour-photo-large':'')}><img src={t.image} alt={detail?(t.imageAlt||t.title):''} loading={detail?'eager':'lazy'} decoding="async" width="1200" height="800" style={{objectPosition:t.imagePosition||'center'}}/><figcaption>{detail?<a href={t.imageSource||t.url} target="_blank" rel="noopener noreferrer">{t.credit} ↗</a>:t.credit}</figcaption></figure>;}
function HikingSeason({id,month}:{id:string;month:number|null}){
 const season=month===null?null:hikeSeason(id,month);
 if(!season)return null;
 return <div className={'hike-season '+season.status}>
  <strong>{season.current} · {season.label}</strong>
  <span>{season.kind} · {season.months}</span>
  {season.status==='transition'&&<small>Winterroute nur bei passenden Verhältnissen.</small>}
 </div>;
}
export default function ToursSection({refreshVersion=0}:{refreshVersion?:number}){
 const [month,setMonth]=useState<number|null>(null);
 useEffect(()=>{
  const update=()=>setMonth(berlinHikeMonth());
  update();
  const timer=setInterval(update,60000);
  return ()=>clearInterval(timer);
 },[]);
 const [sledStatus,setSledStatus]=useState<SledOverview|null>(null),[sledLoading,setSledLoading]=useState(false);
 const [kind,setKind]=useState<TourKind>('walk'),[short,setShort]=useState(false),[selected,setSelected]=useState<string|null>(null);
 const [sledFilter,setSledFilter]=useState<'all'|'open'|'closed'>('all');
 const detail=useRef<HTMLDivElement>(null),cardRefs=useRef<Record<string,HTMLButtonElement|null>>({});
 useEffect(()=>{function sync(){const q=new URLSearchParams(window.location.search),k=q.get('touren');if(kinds.some(t=>t.id===k))setKind(k as TourKind);const id=q.get('tour');setSelected(id&&leisureTours.some(t=>t.id===id&&t.kind!=='walk')?id:null);}sync();window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync);},[]);
 useEffect(()=>{if(selected)detail.current?.focus();},[selected]);
 const needsSledStatus=kind==='sled'||leisureTours.some(t=>t.id===selected&&t.kind==='sled');
 useEffect(()=>{if(!needsSledStatus)return;const controller=new AbortController();let lastFetch=0;async function refresh(){lastFetch=Date.now();setSledLoading(true);try{const response=await fetch('/api/tours/sled-status',{signal:controller.signal});if(!response.ok)throw Error();const data=await response.json();if(!controller.signal.aborted)setSledStatus(data);}catch{if(!controller.signal.aborted)setSledStatus(null);}finally{if(!controller.signal.aborted)setSledLoading(false);}}function resume(){if(document.visibilityState==='visible'&&Date.now()-lastFetch>=2*3600000)refresh();}refresh();const timer=setInterval(resume,2*3600000);document.addEventListener('visibilitychange',resume);return()=>{controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',resume);};},[needsSledStatus,refreshVersion]);
 function update(k:TourKind,id:string|null,history=false){const u=new URL(window.location.href);u.searchParams.set('bereich','tours');u.searchParams.set('touren',k);if(id)u.searchParams.set('tour',id);else u.searchParams.delete('tour');window.history[history?'pushState':'replaceState'](null,'',u);}
 function choose(value:string){const k=value as TourKind;setKind(k);setShort(false);setSelected(null);setSledFilter('all');update(k,null);}
 function open(t:LeisureTour){setSelected(t.id);update(t.kind,t.id,true);}
 function back(){const old=selected;setSelected(null);update(kind,null);requestAnimationFrame(()=>{if(old)cardRefs.current[old]?.focus();});}
 const active=leisureTours.find(t=>t.id===selected&&t.kind!=='walk');
 const sledStatusById=new Map(sledStatus?.items.map(status=>[status.tourId,status]));
 const tours=kind==='sled'
  ?leisureTours.filter(t=>t.kind==='sled'&&t.rental&&(sledFilter==='all'||sledStatusById.get(t.id)?.state===sledFilter))
   .sort((a,b)=>a.drive.min-b.drive.min||a.drive.max-b.drive.max)
  :leisureTours.filter(t=>t.kind===kind&&matchesHikeProfile(t)&&(!short||t.minutes<=120));
 return <section className="leisure-tours"><div className="section-top"><div><span className="eyebrow">Augsburg & Umgebung</span><h2>Raus auf Tour</h2></div></div><SectionPicker label="Tourenart" value={kind} onChange={choose} options={kinds.map(({id,label})=>({id,label}))}><div className="event-source-filter" role="group" aria-label="Tourenart">{kinds.map(t=><button key={t.id} aria-pressed={kind===t.id} onClick={()=>choose(t.id)}><t.icon size={18}/>{t.label}</button>)}</div></SectionPicker>{kind==='walk'?<WalkDestinations refreshVersion={refreshVersion}/>:active?<div className="tour-detail-panel" ref={detail} tabIndex={-1}><button className="learning-back" onClick={back}><ArrowLeft size={20}/>Zur Tourenübersicht</button><header><span className="eyebrow">{active.kind==='hike'?active.level:active.season||active.level}{active.region?` · ${active.region}`:''}</span><h3>{active.title}</h3><p>{active.tip}</p><Stats tour={active}/>{active.kind==='hike'&&<HikingSeason id={active.id} month={month}/>}</header><TourPhoto tour={active} detail/>{active.kind==='sled'&&<SledStatus id={active.id} status={sledStatusById.get(active.id)} detail/>}<dl className="tour-facts"><div><dt>Schwierigkeit</dt><dd>{active.level}</dd></div><div><dt>Start / Parken</dt><dd>{active.start}</dd></div><div><dt>Auto ab 86150 Augsburg</dt><dd>ca. {active.drive.min}–{active.drive.max} Min. einfach<small>Geschätzt, ohne Verkehr und Parkplatzsuche</small></dd></div>{active.lift&&<div><dt>Aufstiegshilfe</dt><dd>{active.lift}</dd></div>}{active.rental&&<div><dt>Rodelverleih</dt><dd>{active.rental.place}<a href={active.rental.url} target="_blank" rel="noopener noreferrer">Verleih prüfen ↗</a></dd></div>}{[['Einkehr',active.refreshment],['Ausblick',active.views],['Abwechslung',active.variety],['Seilbahnumfeld',active.cable]].map(([label,value])=>value?<div key={label}><dt>{label}</dt><dd>{value}</dd></div>:null)}</dl>{active.notice&&<p className="tour-notice">{active.notice}</p>}<TourRoute key={active.id} id={active.id} title={active.title} url={active.url}/><div className="tour-detail-bottom"><div><h4>Verlauf</h4><ol>{active.line.map(l=><li key={l}>{l}</li>)}</ol></div><div><h4>Wege & Bedingungen</h4><p>{active.ground}</p>{active.note&&<p className="tour-data-note">{active.note}</p>}<p className="tour-data-note">{active.drive.note}</p></div></div><a className="tour-open" href={active.url} target="_blank" rel="noopener noreferrer">Originalquelle & aktueller Zustand <ArrowUpRight size={18}/></a><small className="tour-source">{active.source} · geprüft am {active.sourceCheckedAt||'15.11.2026'}</small></div>:<><div className="tour-filter-line"><span>{tours.length} Touren · {kind==='sled'?'Abfahrtslänge und Zeit für den Aufstieg':'Geh-/Fahrzeit ohne Anfahrt und Pausen'}</span>{kind==='hike'&&<strong>8–15 km · 500–900 Höhenmeter</strong>}{kind==='bike'&&<label><input type="checkbox" checked={short} onChange={e=>setShort(e.target.checked)}/> Bis 2 Stunden</label>}</div>{kind==='sled'&&<div className="tour-options"><label>Bahnstatus <select value={sledFilter} onChange={e=>setSledFilter(e.target.value as typeof sledFilter)}><option value="all">Alle Bahnen</option><option value="open">Geöffnet</option><option value="closed">Geschlossen</option></select></label></div>}<div className="event-grid tour-grid">{tours.map(t=><article className="event-card tour-card" key={t.id}><button ref={el=>{cardRefs.current[t.id]=el;}} className="tour-card-button" onClick={()=>open(t)} aria-label={`${t.title}: Steckbrief, Karte und Höhenprofil öffnen`}><TourPhoto tour={t}/><div className="event-copy"><span className="eyebrow">{t.kind!=='hike'&&t.season?`${t.season} · `:''}{t.level}</span><h3>{t.title}</h3>{t.kind==='hike'&&<HikingSeason id={t.id} month={month}/>} {t.kind==='sled'&&<SledStatus id={t.id} status={sledStatusById.get(t.id)}/>}<Stats tour={t}/><p className="tour-start"><MapPin size={16}/>{t.start}</p><p className="tour-card-drive"><Car size={17}/>ca. {t.drive.min}–{t.drive.max} Min. ab 86150</p>{t.rental&&<p className="tour-rental-tag">Verleih: {t.rental.location}</p>}{t.notice&&<span className="tour-attention">Besondere Hinweise im Steckbrief</span>}<span className="tour-card-cta">Steckbrief, Karte & Profil <ChevronRight size={19}/></span></div></button></article>)}</div>{!tours.length&&<p className="empty" role="status">{kind==='sled'?(sledLoading?'Bahnstatus wird geladen …':'Keine Bahn mit diesem Status gefunden.'):'Keine Tour für diese Filter. Auswahl erweitern.'}</p>}</>}{kind!=='walk'&&<p className="tour-footnote">{(active?.kind||kind)==='hike'?'Die Monatsangaben sind Saisonempfehlungen. Vor der Anfahrt Öffnung, Wetter und Wegzustand prüfen.':'Keine Live-Freigabe. Vor der Anfahrt Öffnung, Wetter und Wegzustand prüfen.'}</p>}</section>;
}
