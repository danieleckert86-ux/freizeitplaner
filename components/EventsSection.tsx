'use client';

import {useEffect,useState} from 'react';
import {MapPin,ArrowUpRight,CalendarDays} from 'lucide-react';
import SectionPicker from './SectionPicker';
import EventDateFilter from './EventDateFilter';
import EventCover from './EventCover';
import LeisureIdeas from './LeisureIdeas';
import {eventDateLabel} from '../lib/event-date-label';
import {eventPreviewWindow} from '../lib/event-date-filter';
import {personalEventCategories,filterPersonalEvents,publicPersonalEvent,type PersonalCategory,type PersonalEvent} from '../lib/personal-events';

type Category=PersonalCategory|'all';
const categories:{id:Category;label:string}[]=[{id:'all',label:'Alle Kategorien'},...personalEventCategories];
const availabilityLabel={announced:'Termin angekündigt · Verfügbarkeit offen',available:'Buchbar bei letzter Prüfung',free:'Freier Zugang laut Veranstalter'};
const checkedDate=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeZone:'Europe/Berlin'});

function EventCard({item}:{item:PersonalEvent}){
 return <article className="event-card personal-event-card">
  {item.image_url&&<><EventCover key={item.image_url} src={item.image_url}/>{item.image_credit&&<small className="event-image-note" style={{padding:'4px 12px 0'}}>{item.image_credit}</small>}</>}
  <div className="event-copy">
   <span className="eyebrow">{personalEventCategories.find(c=>c.id===item.category)?.label}</span>
   <h3>{item.title}</h3>
   <p className="event-location"><CalendarDays size={15} aria-hidden="true"/>{eventDateLabel(item.event_date)}{item.end_date&&item.end_date!==item.event_date?' – '+eventDateLabel(item.end_date):''}{item.start_time?' · '+item.start_time+' Uhr':''}</p>
   <p className="event-location"><MapPin size={15} aria-hidden="true"/>{item.location}</p>
   <p className="event-description">{item.description}</p>
   {item.price&&<p className="event-description"><strong>{item.price}</strong></p>}
   <p className="event-footnote">{availabilityLabel[item.availability]}</p>
  </div>
  <div className="event-card-footer"><span>Geprüft: {checkedDate.format(new Date(item.last_verified_at))}</span>
   <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={'Zum Veranstalter: '+item.title}>Details <ArrowUpRight size={14} aria-hidden="true"/></a></div>
 </article>;
}

export default function EventsSection({refreshVersion=0}:{refreshVersion?:number}){
 const [category,setCategory]=useState<Category>('all'),[period,setPeriod]=useState<'all'|'week'>('all'),[day,setDay]=useState('all');
 const [windowRange,setWindowRange]=useState(()=>eventPreviewWindow());
 const [items,setItems]=useState<PersonalEvent[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
  const current=new URLSearchParams(window.location.search).get('events');
  setCategory(categories.find(item=>item.id===current)?.id??'all');
  const timer=setInterval(()=>setWindowRange(old=>{const next=eventPreviewWindow();return old.start===next.start?old:next;}),60000);
  return()=>clearInterval(timer);
 },[]);
 useEffect(()=>{
  const controller=new AbortController();
  async function refresh(){
   setLoading(true);setError('');
   try{
    const response=await fetch('/api/events/personal',{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!Array.isArray(data.items))throw Error();
    const next=data.items.map(publicPersonalEvent);
    if(next.some((item:PersonalEvent|null)=>item===null))throw Error();
    if(!controller.signal.aborted)setItems(next);
   }catch{if(!controller.signal.aborted)setError('Veranstaltungen konnten nicht aktualisiert werden.');}
   finally{if(!controller.signal.aborted)setLoading(false);}
  }
  refresh();
  const timer=setInterval(()=>{if(document.visibilityState==='visible')refresh();},15*60000);
  return()=>{controller.abort();clearInterval(timer);};
 },[refreshVersion,windowRange.start]);
 function choose(id:string){
  const next=categories.find(item=>item.id===id);if(!next)return;
  setCategory(next.id);
  const url=new URL(window.location.href);
  url.searchParams.set('events',next.id==='all'?'editorial':next.id);
  window.history.replaceState(null,'',url);
 }
 const selectedDay=period==='week'&&day>=windowRange.start&&day<=windowRange.end?day:'all';
 const shown=filterPersonalEvents(items,category,windowRange.start,period==='week'?windowRange.end:undefined,selectedDay);
 return <>
  <LeisureIdeas refreshVersion={refreshVersion}/>
  <section className="event-highlights" aria-labelledby="events-title">
  <div className="section-top"><div><h2 id="events-title">Veranstaltungstipps.</h2><p className="event-intro">Persönlich ausgewählte Termine. Direkt beim Veranstalter geprüft.</p></div></div>
  <SectionPicker label="Kategorie" value={category} onChange={choose} options={categories}>
   <div className="event-source-filter event-category-tabs" role="group" aria-label="Veranstaltungskategorie">
    {categories.map(({id,label})=><button type="button" key={id} aria-pressed={category===id} onClick={()=>choose(id)}>{label}</button>)}
   </div>
  </SectionPicker>
  <EventDateFilter start={windowRange.start} end={windowRange.end} period={period} value={selectedDay} onPeriodChange={next=>{setPeriod(next);setDay('all');}} onChange={setDay}/>
  {error&&<p className="error" role="alert">{error}{items.length>0?' Der zuletzt geladene Stand bleibt sichtbar.':''}</p>}
  {loading&&items.length===0?<p className="loading-panel" role="status">Veranstaltungstipps werden geladen …</p>:<>
   {(!error||items.length>0)&&<p className="event-count" aria-live="polite">{shown.length} {shown.length===1?'Veranstaltung':'Veranstaltungen'}</p>}
   {shown.length>0?<div className="event-grid">{shown.map(item=><EventCard key={item.id} item={item}/>)}</div>:
     !error&&<p className="empty" role="status">Keine bestätigten Termine in dieser Auswahl. Neue Tipps erscheinen hier automatisch.</p>}
  </>}
  </section>
 </>;
}
