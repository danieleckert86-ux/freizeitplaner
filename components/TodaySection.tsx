'use client';
import {HideFindButton,useHiddenFinds} from './HiddenFinds';
import {makeFind,leisureFindKey} from '../lib/hidden-finds';
import {useEffect,useState} from 'react';
import {ArrowRight,CalendarDays,CloudSun,House,Briefcase,Newspaper,Store} from 'lucide-react';
import {parseLeisureEdition,type LeisureEdition} from '../lib/personal-leisure';
import {parsePersonalNews,type PersonalNewsEdition} from '../lib/personal-news';
import {HIDDEN_JOBS,parseHiddenJobs} from '../lib/job-feed';
import {todayHousingCount,todayJobCount,todayNews,todayIdeas,currentWeather,todayEventCount} from '../lib/today-summary';
import {weatherCondition} from '../lib/weather-display';
import {openingChange,type OpeningChange,OPENINGS_BASELINE} from '../lib/openings-change';
import WeatherIcon from './WeatherIcon';

type Resource={status:'loading'|'ok'|'error';value:unknown};
type Source='weather'|'ideas'|'news'|'housing'|'jobs'|'events'|'openings';
const routes={weather:'/api/weather',ideas:'/api/aktiv/ideas',news:'/api/news/personal',housing:'/api/immobilien',jobs:'/api/jobs',events:'/api/events/personal',openings:'/api/overview?source=openings'} as const;
const initial=():Record<Source,Resource>=>({weather:{status:'loading',value:null},ideas:{status:'loading',value:null},news:{status:'loading',value:null},housing:{status:'loading',value:null},jobs:{status:'loading',value:null},events:{status:'loading',value:null},openings:{status:'loading',value:null}});
const dateLabel=new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'});
const timeLabel=new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});
const dayLabel=new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'long',timeZone:'Europe/Berlin'});
const numberLabel=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
function field(value:unknown,key:string):unknown{
 return value&&typeof value==='object'?(value as Record<string,unknown>)[key]:undefined;
}
function statusText(source:Resource,valid:string|null){
 if(source.status==='loading')return 'Wird geladen …';
 if(source.status==='error')return 'Gerade nicht erreichbar.';
 return valid??'Aktueller Stand nicht eindeutig verfügbar.';
}
export default function TodaySection({refreshVersion,selectArea}:{refreshVersion:number;selectArea:(id:string,subArea?:'calendar'|'ideas')=>void}){
 const hiddenFinds=useHiddenFinds();
 const [now,setNow]=useState<Date|null>(null),[sources,setSources]=useState(initial),[hidden,setHidden]=useState<Set<string>|null>(null);
 const [openingsChange,setOpeningsChange]=useState<OpeningChange|null>(null);
 useEffect(()=>{
  let active=true;let round=0;let controller:AbortController|null=null;
  function hiddenJobs(){try{setHidden(parseHiddenJobs(window.localStorage.getItem(HIDDEN_JOBS)));}catch{setHidden(null);}}
  function refresh(){
   setNow(new Date());hiddenJobs();controller?.abort();
   controller=new AbortController();const signal=controller.signal;const run=++round;
   setSources(initial());setOpeningsChange(null);
   for(const [key,url] of Object.entries(routes) as [Source,string][]){
    fetch(url,{cache:'no-store',signal}).then(async res=>{if(!res.ok)throw Error();return res.json();}).then(value=>{
     if(active&&!signal.aborted&&round===run){setSources(old=>({...old,[key]:{status:'ok',value}}));if(key==='openings'){try{setOpeningsChange(openingChange(window.localStorage,value,new Date()));}catch{setOpeningsChange(null);}}}
    }).catch(()=>{if(active&&!signal.aborted&&round===run)setSources(old=>({...old,[key]:{status:'error',value:null}}));});
   }
  }
  refresh();const poll=setInterval(refresh,10*60000),clock=setInterval(()=>setNow(new Date()),60000);
  const onStorage=(e:StorageEvent)=>{if(e.key===HIDDEN_JOBS||e.key===null)hiddenJobs(); if(e.key===OPENINGS_BASELINE||e.key===null)refresh();};
  window.addEventListener('focus',refresh);window.addEventListener('storage',onStorage);
  return()=>{active=false;controller?.abort();clearInterval(poll);clearInterval(clock);window.removeEventListener('focus',refresh);window.removeEventListener('storage',onStorage);};
 },[refreshVersion]);
 const weather=now&&sources.weather.status==='ok'?currentWeather(sources.weather.value,now):null;
 const ideasEdition:LeisureEdition|null=sources.ideas.status==='ok'?parseLeisureEdition(field(sources.ideas.value,'edition')):null;
 const newsEdition:PersonalNewsEdition|null=sources.news.status==='ok'?parsePersonalNews(field(sources.news.value,'edition')):null;
 const ideas=now?todayIdeas(ideasEdition,now).filter(idea=>hiddenFinds.visible('idea',leisureFindKey(idea))):[],news=now?todayNews(newsEdition,now):null;
 const housing=now&&sources.housing.status==='ok'?todayHousingCount(field(sources.housing.value,'items'),now):null;
 const jobs=now&&sources.jobs.status==='ok'?todayJobCount(field(sources.jobs.value,'items'),hidden,now):null;
 const events=now&&sources.events.status==='ok'?todayEventCount(field(sources.events.value,'items'),now,hiddenFinds.items===null?null:new Set(hiddenFinds.items.filter(x=>x.kind==='event').map(x=>x.item_key))):null;
 const openingMessage=openingsChange?(openingsChange.kind==='initial'?'Vergleichsbasis auf diesem Gerät erfasst':openingsChange.count===0?'Keine neuen Einträge seit Vergleich':openingsChange.count+' '+(openingsChange.count===1?'neuer Eintrag':'neue Einträge')+' seit Vergleich'):null;
 const newsMessage=news?(news.count+' Artikel in der heutigen Ausgabe'+(news.partial?' · teilweise verfügbar':'')):
  newsEdition?'Letzte Ausgabe: '+dayLabel.format(new Date(newsEdition.edition_date+'T12:00:00Z')):field(sources.news.value,'edition')===null?'Noch keine Tagesausgabe hinterlegt.':null;
 return <section className="today-section" aria-labelledby="today-title">
  <div className="today-heading"><span className="eyebrow">Augsburg · Dein Überblick</span><h2 id="today-title">Heute</h2><p>{now?dateLabel.format(now):'Datum wird geladen …'}</p></div>
  <div className="today-weather today-card">
   {weather?<><WeatherIcon code={weather.code} isDay={weather.isDay} size={66}/><div className="today-weather-main"><small>{weather.fresh?'Aktuelles Wetter':'Letzter Abruf · nicht aktuell bestätigt'}</small><strong>{numberLabel.format(weather.temp)} °C</strong><span>{weatherCondition(weather.code).label}{weather.feels!==null?' · gefühlt '+numberLabel.format(weather.feels)+' °C':''}</span><small>Geprüft: {dayLabel.format(weather.checkedAt)}, {timeLabel.format(weather.checkedAt)} Uhr</small></div></>:<><CloudSun size={33} aria-hidden="true"/><div><h3>Wetter in Augsburg</h3><p>{statusText(sources.weather,null)}</p></div></>}
   <button className="today-link" type="button" onClick={()=>selectArea('weather')}>Zum Wetter <ArrowRight size={16}/></button>
  </div>
  <div className="today-subheading"><div><h3>Heute unternehmen</h3><p>Persönlich ausgewählte Ideen für den restlichen Tag.</p></div><button className="today-link" type="button" onClick={()=>selectArea('city-events','ideas')}>Alle Tipps <ArrowRight size={16}/></button></div>
  {hiddenFinds.items===null?<p className="today-card today-empty">{hiddenFinds.error||'Ausblendungen werden geladen …'}</p>:ideas.length>0?<div className="today-ideas">{ideas.map((idea,index)=><article className="today-card today-idea" key={idea.title}>
    <small>{index===0?'★ Favorit · ':''}{idea.time_window}</small><h4>{idea.title}</h4><p>{idea.description}</p><p className="today-meta">{idea.place} · {idea.duration} · {idea.cost}</p><HideFindButton find={makeFind('idea',leisureFindKey(idea),idea.title+' · '+idea.date)}/>
   </article>)}</div>:<p className="today-card today-empty">{statusText(sources.ideas,ideasEdition?'Kein aktueller Tipp für den restlichen Tag. Weitere Ideen und das Wochenende findest du bei Freizeit & Events.':field(sources.ideas.value,'edition')===null?'Noch keine bestätigten Heute-Tipps.':null)}</p>}
  <div className="today-subheading"><div><h3>Was gibt's Neues?</h3><p>Tagesausgabe, neue Kuratierungen und sichtbare Radartreffer.</p></div></div>
  <div className="today-alerts">
   <button className="today-card today-alert" type="button" onClick={()=>selectArea('news')}><Newspaper size={23} aria-hidden="true"/><span><strong>Nachrichten</strong><small>{statusText(sources.news,newsMessage)}</small></span><ArrowRight size={16} aria-hidden="true"/></button>
   <button className="today-card today-alert" type="button" onClick={()=>selectArea('immobilien')}><House size={23} aria-hidden="true"/><span><strong>Wohn- &amp; Gartenradar</strong><small>{statusText(sources.housing,housing===null?null:housing===0?'Keine neuen Wohntreffer heute':housing+' neue '+(housing===1?'Wohnradar-Anzeige':'Wohnradar-Anzeigen')+' heute')}</small></span><ArrowRight size={16} aria-hidden="true"/></button>
   <button className="today-card today-alert" type="button" onClick={()=>selectArea('jobs')}><Briefcase size={23} aria-hidden="true"/><span><strong>Jobradar</strong><small>{statusText(sources.jobs,jobs===null?null:jobs===0?'Keine neuen sichtbaren Jobs heute':jobs+' '+(jobs===1?'neuer sichtbarer Job':'neue sichtbare Jobs')+' heute')}</small></span><ArrowRight size={16} aria-hidden="true"/></button>
   <button className="today-card today-alert" type="button" onClick={()=>selectArea('city-events','calendar')}><CalendarDays size={23} aria-hidden="true"/><span><strong>Freizeit &amp; Events</strong><small>{statusText(sources.events,events===null?null:events===0?'Keine heute neu aufgenommenen Termine':events+' '+(events===1?'Termin':'Termine')+' heute neu aufgenommen')}</small></span><ArrowRight size={16} aria-hidden="true"/></button>
   <button className="today-card today-alert" type="button" onClick={()=>selectArea('openings')}><Store size={23} aria-hidden="true"/><span><strong>Neu in Augsburg</strong><small>{statusText(sources.openings,openingMessage)}</small></span><ArrowRight size={16} aria-hidden="true"/></button>
  </div>
  <p className="today-footnote"><CalendarDays size={14} aria-hidden="true"/> „Heute“ bezieht sich auf den Augsburger Kalendertag. Neueröffnungen vergleicht Alltagsblick mit der zuletzt auf diesem Gerät gesehenen Liste, da die Quelle nur Monate angibt.</p>
 </section>;
}
