'use client';
import {useEffect,useState} from 'react';
import {RefreshCw,MapPin,ArrowUpRight} from 'lucide-react';
import {LegacyEventDateFilter as EventDateFilter} from './EventDateFilter';
import EventCover from './EventCover';
import {eventDateLabel as date} from '../lib/event-date-label';
import {eventPreviewWindow} from '../lib/event-date-filter';
import {tipCategories,filterWeekTips,type EventWeek,type TipCategory,type WeekTip} from '../lib/event-week';
import {eventTourImage} from '../lib/tour-images';

function TipCard({item,day}:{item:WeekTip;day:string}){
 const shownDate=day==='all'?item.date:day;
 const image=item.categories.includes('outdoor')?eventTourImage(item):item.image;
 return <article className="event-card"><EventCover src={image}/><div className="event-copy">
  <span className="eyebrow">{item.categories.map(c=>tipCategories.find(t=>t.id===c)!.label).join(' · ')}</span>
  <h3>{item.title}</h3>
  <p className="event-date event-date-inline">{date(shownDate)}{item.time?' · '+item.time+' Uhr':''}</p>
  {day==='all'&&item.dates.length>1&&<details><summary>{item.dates.length} Termine</summary><p>{item.dates.map(d=>date(d)).join(' · ')}</p></details>}
  {item.location&&<p className="event-location"><MapPin size={14}/>{item.location}</p>}
  {item.imageNote&&<small>{item.imageNote}</small>}
  <div className="event-card-footer"><span>{item.sources.join(' · ')}</span><a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={'Details zu '+item.title}>Details <ArrowUpRight size={14}/></a></div>
 </div></article>;
}

export default function EventHighlights({category,refreshVersion=0}:{category:TipCategory|'all';refreshVersion?:number}){
 const [data,setData]=useState<EventWeek|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [period,setPeriod]=useState<'week'|'all'>('week');
 const [day,setDay]=useState('all'),[window,setWindow]=useState(()=>eventPreviewWindow());
 useEffect(()=>{const timer=setInterval(()=>setWindow(old=>{const next=eventPreviewWindow();return old.start===next.start?old:next;}),60000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{
  const controller=new AbortController();
  async function refresh(){setLoading(true);setError('');try{const response=await fetch('/api/events/tips?period=all',{signal:controller.signal});if(!response.ok)throw Error();const next:EventWeek=await response.json();if(!controller.signal.aborted)setData(next);}catch{if(!controller.signal.aborted)setError('Die aktuellen Tipps konnten gerade nicht geladen werden.');}finally{if(!controller.signal.aborted)setLoading(false);}}
  refresh();const timer=setInterval(()=>{if(document.visibilityState==='visible')refresh();},15*60000);
  return()=>{controller.abort();clearInterval(timer);};
 },[refreshVersion,window.start]);
 const selectedDay=period==='week'&&day>=window.start&&day<=window.end?day:'all';
 const currentItems=(data?.items||[]).map(i=>({...i,dates:i.dates.filter(d=>d>=window.start&&(period==='all'||d<=window.end))})).filter(i=>i.dates.length).map(i=>({...i,date:i.dates[0]}));
 const items=filterWeekTips(currentItems,selectedDay,category),incomplete=data?.sources.some(s=>s.status!=='ok');
 return <section className="event-highlights" aria-labelledby="events-title">
  <EventDateFilter start={window.start} end={window.end} period={period} value={selectedDay}
   onPeriodChange={next=>{setPeriod(next);setDay('all');}} onChange={setDay}/>
  {loading&&!data&&<p className="loading-panel" role="status"><RefreshCw className="spin" size={20}/> Termine werden geladen …</p>}
  {error&&<p className="error" role="alert">{error}</p>}
  {incomplete&&<p className="event-warning">Einige Quellen sind nur teilweise oder als gespeicherter Stand verfügbar.</p>}
  {data&&<p className="event-count" aria-live="polite">{items.length} {items.length===1?'Veranstaltung':'Veranstaltungen'}{period==='week'&&' · '+(selectedDay==='all'?date(window.start)+' – '+date(window.end):date(selectedDay))}</p>}
  <div className="event-grid">{items.map(item=><TipCard key={item.id} item={item} day={selectedDay}/>)}</div>
  {data&&!items.length&&<p className="empty">Keine bestätigten Termine für diese Auswahl.</p>}
  {data&&<details className="event-source-status"><summary>Quellenstand</summary>{data.sources.map(s=><p key={s.id}>{s.url?<a href={s.url} target="_blank" rel="noopener noreferrer">{s.name} ↗</a>:s.name}: {s.status==='ok'?'aktuell':s.status==='partial'?'teilweise':s.status==='stale'?'gespeicherter Stand':'nicht abrufbar'}{s.checkedAt?' · '+new Date(s.checkedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'}):''}{s.error?' · '+s.error:''}</p>)}</details>}
 </section>;
}
