'use client';
import {useState,useEffect,useCallback} from 'react';
import {RefreshCw,Film,CalendarDays,Store,Activity,CloudSun,Route,Flower2,Newspaper,Compass,House,Briefcase,Sun,ChevronDown} from 'lucide-react';
import {useMediaWatchlist} from '../components/useMediaWatchlist';
import MediaWatchlistSection from '../components/MediaWatchlistSection';
import CinemaSection from '../components/CinemaSection';
import StreamingSection from '../components/StreamingSection';
import EventsSection from '../components/EventsSection';
import TodaySection from '../components/TodaySection';
import CityOpenings from '../components/CityOpenings';
import SwimmingHub from '../components/SwimmingHub';
import KayakHub from '../components/KayakHub';
import WeatherSection from '../components/WeatherSection';
import BeesSection from '../components/BeesSection';
import dynamic from 'next/dynamic';
const AktivSection=dynamic(()=>import('../components/AktivSection'),{loading:()=> <p className="loading-panel">Deine Übersicht wird geöffnet …</p>});
const YogaSection=dynamic(()=>import('../components/YogaSection'),{loading:()=> <p className="loading-panel">Kursplan wird geöffnet …</p>});
const ToursSection=dynamic(()=>import('../components/ToursSection'),{loading:()=> <p className="loading-panel">Touren werden geöffnet …</p>});
const NewsSection=dynamic(()=>import('../components/NewsSection'),{loading:()=> <p className="loading-panel">Nachrichten werden geladen …</p>});
const ImmobilienSection=dynamic(()=>import('../components/ImmobilienRadar'),{loading:()=> <p className="loading-panel">Immobilien werden geöffnet …</p>});
const JobsSection=dynamic(()=>import('../components/JobsSection'),{loading:()=> <p className="loading-panel">Jobradar wird geöffnet …</p>});
import type {Overview} from '../lib/sources';
const tabs = [
 {id:'today',name:'Heute',icon:Sun},
 {id:'aktiv',name:'Wochenziele',icon:Compass},
 {id:'weather',name:'Wetter',icon:CloudSun},
 {id:'news',name:'Nachrichten',icon:Newspaper},
 {id:'kayak',name:'Sport',icon:Activity,children:[
  {id:'kayak',name:'Kajak'}, {id:'swimming',name:'Schwimmen'}, {id:'yoga',name:'Yoga'},
 ]},
 {id:'tours',name:'Ausflüge & Touren',icon:Route},
 {id:'cinema',name:'Kino & Streaming',icon:Film,children:[
  {id:'cinema',name:'Kino'}, {id:'streaming',name:'Streaming'}, {id:'gemerkt',name:'Gemerkt'},
 ]},
 {id:'city-events',name:'Freizeit & Events',icon:CalendarDays},
 {id:'openings',name:'Neu in Augsburg',icon:Store},
 {id:'bees',name:'Bienen',icon:Flower2},
 {id:'immobilien',name:'Wohn- & Gartenradar',icon:House},
 {id:'jobs',name:'Jobradar',icon:Briefcase},
];

const navGroups=[
 {label:'Alltag',ids:['today','weather','news','aktiv']},
 {label:'Freizeit',ids:['city-events','tours','cinema','kayak','openings']},
 {label:'Meine Themen',ids:['immobilien','jobs','bees']},
] as const;

function findTab(id:string){
 return tabs.find(tab=>tab.id===id || tab.children?.some(item=>item.id===id));
}

function MainNavigation({active,selectArea}:{active:string;selectArea:(id:string)=>void}){
 const current=findTab(active);
 const [mobileOpen,setMobileOpen]=useState(false);
 const expanded=mobileOpen;
 const CurrentIcon=current?.icon||Sun;
 function choose(id:string){setMobileOpen(false);selectArea(id);}
 return <>
  <div className="grouped-areas alltags-nav">
   <button type="button" className="mobile-nav-toggle" aria-expanded={expanded} aria-controls="main-area-navigation" onClick={()=>setMobileOpen(open=>!open)}><CurrentIcon size={20} aria-hidden="true"/><span>{current?.name||'Heute'}<small>Bereich wechseln</small></span><ChevronDown size={18} aria-hidden="true"/></button>
   <nav id="main-area-navigation" className="main-tabs" data-expanded={expanded} aria-label="Bereiche">
    {navGroups.map(group=><div key={group.label} className="nav-group" role="group" aria-label={group.label}>
     <span className="nav-group-label">{group.label}</span>
     <div className="nav-group-items">{group.ids.map(id=>{const tab=tabs.find(item=>item.id===id)!;return <button key={tab.id} type="button" aria-pressed={current===tab} className={current===tab?'selected':''} onClick={()=>choose(tab.id)}>
      <tab.icon size={18} aria-hidden="true"/><span>{tab.name}</span>
     </button>;})}</div>
    </div>)}
   </nav>
  </div>
  {current?.children&&<nav className="area-subtabs" aria-label={current.name}>
   {current.children.map(item=><button key={item.id} type="button" aria-pressed={active===item.id} onClick={()=>choose(item.id)}>{item.name}</button>)}
  </nav>}
 </>;
}
export default function Page(){const watchlist=useMediaWatchlist();const [active,setActive]=useState<string|null>(null),[data,setData]=useState<Overview[]>([]),[yogaVisited,setYogaVisited]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[cinemaRefresh,setCinemaRefresh]=useState(0);const refresh=useCallback(async()=>{setLoading(true);setError('');try{const r=await fetch('/api/overview?source=openings');if(!r.ok)throw Error();setData(await r.json());}catch{setError('Die Übersichten konnten gerade nicht aktualisiert werden. Bitte versuche es erneut.');}finally{setLoading(false);}},[]);useEffect(()=>{const area=new URLSearchParams(window.location.search).get('bereich');setActive(area&&findTab(area)?area:'today');},[]);useEffect(()=>{if(active==='yoga')setYogaVisited(true);},[active]);useEffect(()=>{if(active!=='openings')return;refresh();const t=setInterval(()=>{if(document.visibilityState==='visible')refresh();},15*60*1000);return()=>clearInterval(t);},[active,refresh]);function selectArea(id:string,subArea?:'calendar'|'ideas'){setActive(id);const url=new URL(window.location.href);url.searchParams.set('bereich',id);if(id!=='immobilien')url.searchParams.delete('radar');if(id!=='kayak')url.searchParams.delete('kajak');if(id!=='swimming')url.searchParams.delete('schwimmen');if(id!=='tours'){url.searchParams.delete('touren');url.searchParams.delete('tour');}if(id!=='city-events'){url.searchParams.delete('events');url.searchParams.delete('eventview');}else if(subArea==='calendar'){url.searchParams.set('eventview','calendar');}else if(subArea==='ideas'){url.searchParams.set('eventview','ideas');url.searchParams.delete('events');}window.history.replaceState(null,'',url);}const selectedSource=data.find(s=>s.id===active);return <><header><a className="brand" href="/" aria-label="Alltagsblick Startseite"><img src="/favicon.svg?v=4" alt="" width="48" height="48"/></a><span className="brand-name">alltagsblick<span>AUGSBURG</span></span><div className="header-right"><button className="refresh" onClick={()=>{setCinemaRefresh(n=>n+1);if(active==='openings')refresh();}} disabled={active==='openings'&&loading} aria-label="Übersichten aktualisieren"><RefreshCw size={18} className={loading?'spin':''}/><span>{loading?'Lädt …':'Aktualisieren'}</span></button></div></header><main><h1 className="sr-only">Alltagsblick · Augsburg</h1><MainNavigation active={active||'today'} selectArea={selectArea}/>{active==='today'&&<TodaySection refreshVersion={cinemaRefresh} selectArea={selectArea}/>}{error&&active==='openings'&&<p role="alert" className="error">{error}</p>}{findTab(active??'')?.id==='cinema'&&watchlist.error&&<p className="error" role="alert">{watchlist.error}</p>}{active==='cinema'&&<CinemaSection refreshVersion={cinemaRefresh} watchlist={watchlist}/>}{active==='gemerkt'&&<MediaWatchlistSection refreshVersion={cinemaRefresh} watchlist={watchlist} openCinema={()=>selectArea('cinema')}/>}
{active==='aktiv'&&<AktivSection refreshVersion={cinemaRefresh}/>}{yogaVisited&&<div hidden={active!=='yoga'}><YogaSection/></div>}{active==='tours'&&<ToursSection refreshVersion={cinemaRefresh}/>}{active==='news'&&<NewsSection refreshVersion={cinemaRefresh}/>}{active==='immobilien'&&<ImmobilienSection refreshVersion={cinemaRefresh}/>}{active==='jobs'&&<JobsSection refreshVersion={cinemaRefresh}/>}{active==='bees'&&<BeesSection refreshVersion={cinemaRefresh}/>}{active==='weather'&&<WeatherSection refreshVersion={cinemaRefresh}/>}{active==='kayak'&&<KayakHub refreshVersion={cinemaRefresh}/>}{active==='swimming'&&<SwimmingHub refreshVersion={cinemaRefresh}/>}{active==='streaming'&&<StreamingSection refreshVersion={cinemaRefresh} watchlist={watchlist}/>}{active==='city-events'&&<EventsSection refreshVersion={cinemaRefresh}/>}{active==='openings'&&<CityOpenings source={selectedSource} loading={loading}/>}</main><footer><span>alltagsblick<span className="brand-dot">.</span> <small>Augsburg</small></span><a href="#">Nach oben ↑</a></footer></>;}
